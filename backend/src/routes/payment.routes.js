import { Router } from 'express';
import {
  getPaymentConfig,
  handlePaymobWebhook,
  initiatePaymobPayment,
} from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/config', getPaymentConfig);
router.post('/paymob/webhook', handlePaymobWebhook);
router.post('/paymob/intention', authenticate, initiatePaymobPayment);

export default router;
