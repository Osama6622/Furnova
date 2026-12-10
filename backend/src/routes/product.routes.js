import { Router } from 'express';
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImages,
} from '../controllers/product.controller.js';
import { getProductReviews, createProductReview } from '../controllers/review.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadProductImages } from '../middleware/upload.js';
import { createProductSchema, updateProductSchema } from '../validators/product.validator.js';
import { createReviewSchema } from '../validators/extras.validator.js';

const router = Router();

router.get('/', listProducts);
router.post(
  '/upload',
  authenticate,
  authorize('ADMIN'),
  uploadProductImages.array('images', 6),
  uploadImages
);
router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', authenticate, validate(createReviewSchema), createProductReview);
router.get('/:id', getProductById);
router.post('/', authenticate, authorize('ADMIN'), validate(createProductSchema), createProduct);
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateProductSchema), updateProduct);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteProduct);

export default router;
