import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getEffectivePrice,
  roundMoney,
  calculateShippingCost,
  TAX_RATE,
} from '../utils/pricing.js';

async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }
  return cart;
}

async function serializeCart(userId) {
  const cart = await getOrCreateCart(userId);
  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        include: {
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
          category: { select: { id: true, name: true, nameAr: true, slug: true } },
          brand: { select: { id: true, name: true } },
        },
      },
    },
  });

  let subtotal = 0;
  let itemCount = 0;

  const formattedItems = items.map((item) => {
    const unitPrice = getEffectivePrice(item.product);
    const lineTotal = roundMoney(unitPrice * item.quantity);
    subtotal += lineTotal;
    itemCount += item.quantity;

    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      unitPrice,
      lineTotal,
      product: {
        id: item.product.id,
        name: item.product.name,
        nameAr: item.product.nameAr,
        slug: item.product.slug,
        price: Number(item.product.price),
        discountPrice: item.product.discountPrice !== null ? Number(item.product.discountPrice) : null,
        stock: item.product.stock,
        isActive: item.product.isActive,
        image: item.product.images[0]?.url || null,
        category: item.product.category,
        brand: item.product.brand,
      },
    };
  });

  subtotal = roundMoney(subtotal);
  const estimatedShipping = calculateShippingCost(subtotal, 'STANDARD');
  const estimatedTax = roundMoney(subtotal * TAX_RATE);
  const estimatedTotal = roundMoney(subtotal + estimatedShipping + estimatedTax);

  return {
    id: cart.id,
    items: formattedItems,
    itemCount,
    subtotal,
    estimatedShipping,
    estimatedTax,
    estimatedTotal,
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await serializeCart(req.user.id);
  res.json({ success: true, data: { cart } });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity, selectedColor = '', selectedSize = '' } = req.body;

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new AppError('Product is not available.', 404);
  }
  if (product.stock < quantity) {
    throw new AppError(`Only ${product.stock} item(s) available in stock.`, 400);
  }

  const cart = await getOrCreateCart(req.user.id);
  const existing = await prisma.cartItem.findUnique({
    where: {
      cartId_productId_selectedColor_selectedSize: {
        cartId: cart.id,
        productId,
        selectedColor,
        selectedSize,
      },
    },
  });

  if (existing) {
    const newQty = existing.quantity + quantity;
    if (newQty > product.stock) {
      throw new AppError(`Cannot exceed available stock of ${product.stock}.`, 400);
    }
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: newQty },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        quantity,
        selectedColor,
        selectedSize,
      },
    });
  }

  const updatedCart = await serializeCart(req.user.id);
  res.status(201).json({
    success: true,
    message: 'Added to cart.',
    data: { cart: updatedCart },
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  const cart = await getOrCreateCart(req.user.id);
  const item = await prisma.cartItem.findFirst({
    where: { id, cartId: cart.id },
    include: { product: true },
  });

  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }
  if (quantity > item.product.stock) {
    throw new AppError(`Only ${item.product.stock} unit(s) available in stock.`, 400);
  }

  await prisma.cartItem.update({
    where: { id },
    data: { quantity },
  });

  const updatedCart = await serializeCart(req.user.id);
  res.json({
    success: true,
    message: 'Cart updated.',
    data: { cart: updatedCart },
  });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const cart = await getOrCreateCart(req.user.id);

  const item = await prisma.cartItem.findFirst({ where: { id, cartId: cart.id } });
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  await prisma.cartItem.delete({ where: { id } });
  const updatedCart = await serializeCart(req.user.id);

  res.json({
    success: true,
    message: 'Item removed from cart.',
    data: { cart: updatedCart },
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  const updatedCart = await serializeCart(req.user.id);

  res.json({
    success: true,
    message: 'Cart cleared.',
    data: { cart: updatedCart },
  });
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const { items } = req.body;
  const cart = await getOrCreateCart(req.user.id);

  for (const guestItem of items) {
    const product = await prisma.product.findUnique({ where: { id: guestItem.productId } });
    if (!product || !product.isActive || product.stock <= 0) continue;

    const selectedColor = guestItem.selectedColor || '';
    const selectedSize = guestItem.selectedSize || '';
    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_productId_selectedColor_selectedSize: {
          cartId: cart.id,
          productId: guestItem.productId,
          selectedColor,
          selectedSize,
        },
      },
    });

    if (existing) {
      const mergedQty = Math.min(product.stock, existing.quantity + guestItem.quantity);
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: mergedQty },
      });
    } else {
      const clampedQty = Math.min(product.stock, guestItem.quantity);
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: guestItem.productId,
          quantity: clampedQty,
          selectedColor,
          selectedSize,
        },
      });
    }
  }

  const updatedCart = await serializeCart(req.user.id);
  res.json({
    success: true,
    message: 'Guest cart merged with your account.',
    data: { cart: updatedCart },
  });
});
