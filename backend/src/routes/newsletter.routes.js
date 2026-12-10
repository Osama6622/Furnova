import { Router } from 'express';
import { subscribeNewsletter } from '../controllers/newsletter.controller.js';
import { validate } from '../middleware/validate.js';
import { newsletterSchema } from '../validators/extras.validator.js';

const router = Router();
router.post('/subscribe', validate(newsletterSchema), subscribeNewsletter);

export default router;
