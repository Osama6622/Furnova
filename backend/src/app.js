import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { languageMiddleware } from './middleware/lang.js';

const app = express();

// Behind Vercel's proxy the real client IP is in X-Forwarded-For; needed for rate limiting.
if (env.isVercel || process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

// Optional regex for extra origins, e.g. Vercel preview URLs: ^https://furnova-web-.*\.vercel\.app$
const originRegex = process.env.CORS_ORIGIN_REGEX ? new RegExp(process.env.CORS_ORIGIN_REGEX) : null;

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow same-origin/tools (no Origin header), configured frontends, and localhost in dev.
      const isLocalDev = !env.isProduction && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || '');
      const allowed =
        !origin || isLocalDev || env.frontendUrls.includes(origin) || (originRegex && originRegex.test(origin));
      return cb(null, Boolean(allowed));
    },
    credentials: true,
  })
);

app.get('/', (_req, res) => {
  res.json({ success: true, service: 'Furnova API', docs: '/api/health' });
});

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve locally uploaded product images (on Vercel, images live in Vercel Blob instead)
if (!env.isVercel) {
  app.use('/uploads', express.static(path.resolve(process.cwd(), env.uploadDir)));
}

// API routes
app.use(languageMiddleware);
app.use('/api', apiLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
