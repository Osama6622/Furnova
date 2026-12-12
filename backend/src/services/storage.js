import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Checks the file's real bytes, not just the browser-supplied MIME type.
function detectImageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.toString('ascii', 4, 8) === 'ftyp' && /avi[fs]/.test(buf.toString('ascii', 8, 12))) return 'avif';
  return null;
}

/**
 * Saves an uploaded image and returns its public URL.
 * - If BLOB_READ_WRITE_TOKEN is set (Vercel), uploads to Vercel Blob → absolute https URL.
 * - Otherwise writes to the local uploads/ folder → "/uploads/<file>" served by Express.
 */
export async function saveImage(file) {
  const type = detectImageType(file.buffer);
  if (!type) {
    throw new AppError('Only JPEG, PNG, WebP, and AVIF images are allowed.', 400);
  }
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${type}`;

  if (env.blobToken) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`products/${filename}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
      token: env.blobToken,
    });
    return blob.url;
  }

  if (env.isVercel) {
    throw new AppError('Image storage is not configured. Connect a Vercel Blob store to this project.', 500);
  }

  const dir = path.resolve(process.cwd(), env.uploadDir);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), file.buffer);
  return `/uploads/${filename}`;
}
