import { z } from 'zod';

/**
 * A product image is either:
 *  - a server-hosted relative path: /product-images/<file> (built-in art)
 *    or /uploads/<file> (vendor/admin uploads), or
 *  - an absolute http(s) URL.
 * Relative paths must not contain traversal segments or backslashes.
 */
export function isValidProductImage(value) {
  if (typeof value !== 'string') return false;
  const image = value.trim();
  if (!image || image.length > 500 || image.includes('\\') || image.includes('..')) {
    return false;
  }
  if (image.startsWith('/product-images/') || image.startsWith('/uploads/')) {
    // Require an actual file name after the prefix, no query tricks needed.
    return /^\/[a-z-]+\/[A-Za-z0-9._/-]+$/.test(image) && !image.endsWith('/');
  }
  try {
    const url = new URL(image);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export const productImageSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isValidProductImage, {
    message:
      'Image must be an http(s) URL or a server path starting with /product-images/ or /uploads/',
  });

export const productImagesSchema = z.array(productImageSchema).max(8);
