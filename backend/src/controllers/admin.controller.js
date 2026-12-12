import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { roundMoney } from '../utils/pricing.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    revenueAgg,
    totalOrders,
    totalCustomers,
    totalProducts,
    lowStockCount,
    ordersByStatus,
    recentOrders,
    bestSellingProducts,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { status: { not: 'CANCELLED' } },
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
    }),
    prisma.order.count(),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: true, stock: { lte: 8 } } }),
    prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      take: 6,
      orderBy: { soldCount: 'desc' },
      include: {
        category: { select: { name: true, nameAr: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
      },
    }),
  ]);

  res.json({
    success: true,
    data: {
      overview: {
        totalRevenue: roundMoney(Number(revenueAgg._sum.totalAmount || 0)),
        averageOrderValue: roundMoney(Number(revenueAgg._avg.totalAmount || 0)),
        totalOrders,
        totalCustomers,
        totalProducts,
        lowStockCount,
      },
      ordersByStatus: ordersByStatus.map((s) => ({
        status: s.status,
        count: s._count._all,
      })),
      recentOrders: recentOrders.map((o) => ({
        ...o,
        totalAmount: Number(o.totalAmount),
        itemCount: o._count.items,
      })),
      bestSellingProducts: bestSellingProducts.map((p) => ({
        id: p.id,
        name: p.name,
        nameAr: p.nameAr,
        slug: p.slug,
        price: Number(p.price),
        discountPrice: p.discountPrice !== null ? Number(p.discountPrice) : null,
        stock: p.stock,
        soldCount: p.soldCount,
        category: p.category.name,
        categoryAr: p.category.nameAr,
        image: p.images[0]?.url || null,
      })),
    },
  });
});

export const getRevenueStats = asyncHandler(async (_req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const orders = await prisma.order.findMany({
    where: {
      status: { not: 'CANCELLED' },
      createdAt: { gte: sixMonthsAgo },
    },
    select: {
      totalAmount: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  // Build ordered 6-month buckets
  const buckets = [];
  const bucketMap = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    const entry = { key, label, revenue: 0, orders: 0 };
    buckets.push(entry);
    bucketMap[key] = entry;
  }

  for (const order of orders) {
    const d = new Date(order.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (bucketMap[key]) {
      bucketMap[key].revenue = roundMoney(bucketMap[key].revenue + Number(order.totalAmount));
      bucketMap[key].orders += 1;
    }
  }

  res.json({
    success: true,
    data: { monthly: buckets },
  });
});

export const listAllOrders = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (status) where.status = status;
  if (search && search.trim()) {
    const term = search.trim();
    where.OR = [
      { orderNumber: { contains: term, mode: 'insensitive' } },
      { shippingName: { contains: term, mode: 'insensitive' } },
      { shippingEmail: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        items: true,
        payment: true,
      },
    }),
  ]);

  res.json({
    success: true,
    data: {
      orders: orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        shippingCost: Number(o.shippingCost),
        taxAmount: Number(o.taxAmount),
        totalAmount: Number(o.totalAmount),
      })),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, paymentStatus, trackingNumber } = req.body;

  const existing = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!existing) {
    throw new AppError('Order not found.', 404);
  }

  const updated = await prisma.$transaction(async (tx) => {
    // Restore stock if transitioning into CANCELLED from a non-cancelled state
    if (status === 'CANCELLED' && existing.status !== 'CANCELLED') {
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity }, soldCount: { decrement: item.quantity } },
        });
      }
    }

    const order = await tx.order.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
      },
      include: {
        items: true,
        payment: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (paymentStatus && order.payment) {
      await tx.payment.update({
        where: { id: order.payment.id },
        data: {
          status: paymentStatus,
          paidAt: paymentStatus === 'PAID' ? new Date() : order.payment.paidAt,
        },
      });
    }

    return order;
  });

  res.json({
    success: true,
    message: 'Order updated successfully.',
    data: {
      order: {
        ...updated,
        totalAmount: Number(updated.totalAmount),
      },
    },
  });
});

export const listCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const where = { role: 'CUSTOMER' };
  if (search && search.trim()) {
    const term = search.trim();
    where.OR = [
      { firstName: { contains: term, mode: 'insensitive' } },
      { lastName: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
    ];
  }

  const customers = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      isActive: true,
      createdAt: true,
      _count: { select: { orders: true } },
      orders: {
        where: { status: { not: 'CANCELLED' } },
        select: { totalAmount: true },
      },
    },
  });

  res.json({
    success: true,
    data: {
      customers: customers.map((c) => ({
        id: c.id,
        email: c.email,
        firstName: c.firstName,
        lastName: c.lastName,
        phone: c.phone,
        isActive: c.isActive,
        createdAt: c.createdAt,
        orderCount: c._count.orders,
        totalSpent: roundMoney(
          c.orders.reduce((sum, o) => sum + Number(o.totalAmount), 0)
        ),
      })),
    },
  });
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const customer = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      addresses: true,
      orders: {
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      },
    },
  });

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  res.json({
    success: true,
    data: {
      customer: {
        ...customer,
        orders: customer.orders.map((o) => ({
          ...o,
          totalAmount: Number(o.totalAmount),
        })),
      },
    },
  });
});

export const toggleCustomerStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const customer = await prisma.user.findUnique({ where: { id } });
  if (!customer || customer.role === 'ADMIN') {
    throw new AppError('Customer not found.', 404);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive: !customer.isActive },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      isActive: true,
    },
  });

  res.json({
    success: true,
    message: `Customer account ${updated.isActive ? 'activated' : 'deactivated'}.`,
    data: { customer: updated },
  });
});
