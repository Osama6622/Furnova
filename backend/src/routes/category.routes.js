import { Router } from 'express';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCategorySchema, updateCategorySchema } from '../validators/product.validator.js';

const router = Router();

router.get('/', listCategories);
router.post('/', authenticate, authorize('ADMIN'), validate(createCategorySchema), createCategory);
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateCategorySchema), updateCategory);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteCategory);

export default router;
