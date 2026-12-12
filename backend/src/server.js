import app from './app.js';
import { env } from './config/env.js';
import prisma from './config/prisma.js';

// On Vercel the platform imports this module and serves the exported app as a
// serverless function — it must NOT call app.listen(). Locally we start a server.
if (!process.env.VERCEL) {
  (async () => {
    try {
      await prisma.$connect();
      console.log('Connected to PostgreSQL database.');
      app.listen(env.port, () => {
        console.log(`Furnova API server running on http://localhost:${env.port}`);
      });
    } catch (err) {
      console.error('Failed to start Furnova API server:', err);
      process.exit(1);
    }
  })();
}

export default app;
