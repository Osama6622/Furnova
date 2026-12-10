import app from './app.js';
import { env } from './config/env.js';
import prisma from './config/prisma.js';

async function startServer() {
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
}

startServer();
