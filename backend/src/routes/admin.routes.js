import { Router } from 'express';
import {
  getDashboardStats,
  getRevenueStats,
  listAllOrders,
  updateOrderStatus,
  listCustomers,
  getCustomerById,
  toggleCustomerStatus,
} from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateOrderStatusSchema } from '../validators/commerce.validator.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', getDashboardStats);
router.get('/revenue', getRevenueStats);
router.get('/orders', listAllOrders);
router.put('/orders/:id', validate(updateOrderStatusSchema), updateOrderStatus);
router.get('/customers', listCustomers);
router.get('/customers/:id', getCustomerById);
router.patch('/customers/:id/toggle-status', toggleCustomerStatus);

export default router;
