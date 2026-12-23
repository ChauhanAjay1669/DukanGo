import { Router } from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { USER_ROLES } from '@dukaango/shared-constants';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// server/src/modules/uploads -> server/uploads/products
const UPLOAD_DIR = path.resolve(__dirname, '../../../uploads/products');
const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024; // 2.5 MB decoded

const MIME_TO_EXT = Object.freeze({
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
});

const uploadProductImageSchema = z.object({
  fileName: z.string().trim().max(200).optional().default('product-image'),
  mimeType: z.enum(Object.keys(MIME_TO_EXT)),
  dataBase64: z.string().min(1),
});

function matchesMagicBytes(buffer, mimeType) {
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 && // P
      buffer[2] === 0x4e && // N
      buffer[3] === 0x47 && // G
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

const router = Router();

router.post(
  '/product-image',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = uploadProductImageSchema.parse(req.body);

    // Accept a raw base64 string or a full data URL.
    const base64 = input.dataBase64.replace(/^data:[^;,]+;base64,/, '').replace(/\s/g, '');
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      throw new AppError('Image data is not valid base64', 400, 'INVALID_IMAGE_DATA');
    }

    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length === 0) {
      throw new AppError('Image data is empty', 400, 'INVALID_IMAGE_DATA');
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new AppError('Image must be 2.5 MB or smaller', 413, 'IMAGE_TOO_LARGE');
    }
    if (!matchesMagicBytes(buffer, input.mimeType)) {
      throw new AppError(
        'Image content does not match its declared type (PNG, JPEG or WebP only)',
        400,
        'IMAGE_TYPE_MISMATCH'
      );
    }

    // Never trust the client file name for the stored path.
    const fileName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}.${MIME_TO_EXT[input.mimeType]}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);

    res.status(201).json({
      success: true,
      data: { imageUrl: `/uploads/products/${fileName}` },
    });
  })
);

export default router;
