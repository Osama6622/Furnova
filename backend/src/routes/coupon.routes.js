import { Router } from 'express';
import {
  validateCoupon,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/coupon.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  validateCouponSchema,
  createCouponSchema,
  updateCouponSchema,
} from '../validators/extras.validator.js';

const router = Router();

router.post('/validate', validate(validateCouponSchema), validateCoupon);
router.get('/', authenticate, authorize('ADMIN'), listCoupons);
router.post('/', authenticate, authorize('ADMIN'), validate(createCouponSchema), createCoupon);
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateCouponSchema), updateCoupon);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteCoupon);

export default router;
