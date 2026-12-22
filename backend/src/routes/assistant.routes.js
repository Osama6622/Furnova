import { Router } from 'express';
import { chatWithAssistant } from '../controllers/assistant.controller.js';
import { assistantLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { assistantChatSchema } from '../validators/assistant.validator.js';

const router = Router();

router.post('/chat', assistantLimiter, validate(assistantChatSchema), chatWithAssistant);

export default router;
