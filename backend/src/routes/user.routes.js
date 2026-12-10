import { Router } from 'express';
import {
  updateProfile,
  changePassword,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/auth.validator.js';
import { addressSchema } from '../validators/extras.validator.js';

const router = Router();

router.use(authenticate);

router.put('/profile', validate(updateProfileSchema), updateProfile);
router.put('/password', validate(changePasswordSchema), changePassword);
router.get('/addresses', getAddresses);
router.post('/addresses', validate(addressSchema), createAddress);
router.put('/addresses/:id', validate(addressSchema.partial()), updateAddress);
router.delete('/addresses/:id', deleteAddress);

export default router;
