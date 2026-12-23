import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Never run production with a guessable signing key.
if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be set to a random string of at least 32 characters in production.');
}

export const env = {
  nodeEnv,
  isProduction,
  isVercel: Boolean(process.env.VERCEL),
  port: Number(process.env.PORT) || 5001,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'furnova-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Comma-separated list, e.g. "https://furnova.vercel.app,https://www.furnova.com"
  frontendUrls: (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((u) => u.trim().replace(/\/$/, ''))
    .filter(Boolean),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  // Vercel functions accept request bodies up to 4.5 MB, so keep uploads below that there.
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || (process.env.VERCEL ? 4 : 5),
  blobToken: process.env.BLOB_READ_WRITE_TOKEN || '',
  aiGatewayApiKey: process.env.AI_GATEWAY_API_KEY || '',
  vercelOidcToken: process.env.VERCEL_OIDC_TOKEN || '',
  aiGatewayModel: process.env.AI_GATEWAY_MODEL || 'google/gemini-3-flash',
  // Paymob Unified Checkout (Intention API v1) — Egypt (accept.paymob.com) & KSA (ksa.paymob.com)
  paymobBaseUrl: (process.env.PAYMOB_BASE_URL || 'https://accept.paymob.com').replace(/\/$/, ''),
  paymobSecretKey: process.env.PAYMOB_SECRET_KEY || '',
  paymobPublicKey: process.env.PAYMOB_PUBLIC_KEY || '',
  paymobHmacSecret: process.env.PAYMOB_HMAC_SECRET || '',
  paymobIntegrationIds: (process.env.PAYMOB_INTEGRATION_IDS || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => (/^\d+$/.test(v) ? Number(v) : v)),
  paymobDefaultCurrency: (process.env.PAYMOB_DEFAULT_CURRENCY || 'EGP').trim().toUpperCase(),
  backendPublicUrl: (process.env.BACKEND_PUBLIC_URL || '').replace(/\/$/, ''),
};

// Backwards-compatible single value (first allowed origin).
env.frontendUrl = env.frontendUrls[0];
