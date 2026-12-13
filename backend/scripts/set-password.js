// Set (or reset) a user's password.
//
// Usage (from the backend folder):
//   node scripts/set-password.js <email> <new-password>
//
// Against the live Neon database, prefix it with the database URLs, e.g.:
//   DATABASE_URL="..." DATABASE_URL_UNPOOLED="..." node scripts/set-password.js admin@furnova.com 'NewPass123!'
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error('Usage: node scripts/set-password.js <email> <new-password>');
  process.exit(1);
}
if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    console.error(`No user found with email ${email}`);
    process.exit(1);
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(password, 10), isActive: true, resetToken: null, resetTokenExp: null },
  });
  const host = (process.env.DATABASE_URL || '').split('@')[1]?.split('/')[0] || 'unknown host';
  console.log(`Password updated for ${user.email} (${user.role}) on ${host}.`);
} finally {
  await prisma.$disconnect();
}
