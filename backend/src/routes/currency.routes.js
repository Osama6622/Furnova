import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { listCurrencies, updateCurrency } from '../controllers/currency.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateCurrencySchema } from '../validators/currency.validator.js';
import { env } from '../config/env.js';

const router = Router();

// Public list. If an admin token is present, `?all=true` also returns disabled currencies.
const optionalAdmin = (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (req.query.all === 'true' && header.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.slice(7), env.jwtSecret);
      req.user = { id: decoded.userId, role: decoded.role };
    } catch {
      /* treat as anonymous */
    }
  }
  next();
};

router.get('/', optionalAdmin, listCurrencies);
router.put('/:code', authenticate, authorize('ADMIN'), validate(updateCurrencySchema), updateCurrency);

export default router;
