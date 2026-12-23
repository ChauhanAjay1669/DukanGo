import { z } from 'zod';
import { UNITS } from '@dukaango/shared-constants';
import { PRODUCT_STATUS, PRODUCT_VERIFICATION_STATUS } from '../../models/Product.js';
import { productImagesSchema } from '../../utils/productImage.js';

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().max(80).default(''),
  categoryId: z.string().optional(),
  categoryName: z.string().trim().min(2).max(80).optional(),
  subcategoryId: z.string().optional().nullable(),
  variant: z.string().trim().max(80).default(''),
  packageSize: z.string().trim().min(1).max(40),
  unit: z.enum(UNITS),
  barcode: z.string().trim().optional(),
  gtin: z.string().trim().optional(),
  description: z.string().trim().max(1000).default(''),
  images: productImagesSchema.default([]),
  searchKeywords: z.array(z.string().trim()).default([]),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  brand: z.string().trim().max(80).optional(),
  variant: z.string().trim().max(80).optional(),
  packageSize: z.string().trim().min(1).max(40).optional(),
  unit: z.enum(UNITS).optional(),
  description: z.string().trim().max(1000).optional(),
  images: productImagesSchema.optional(),
  searchKeywords: z.array(z.string().trim()).optional(),
  productStatus: z.enum(Object.values(PRODUCT_STATUS)).optional(),
  verificationStatus: z.enum(Object.values(PRODUCT_VERIFICATION_STATUS)).optional(),
});

export const listProductsQuerySchema = z.object({
  q: z.string().trim().optional(),
  categoryId: z.string().optional(),
  brand: z.string().trim().optional(),
  verificationStatus: z.enum(Object.values(PRODUCT_VERIFICATION_STATUS)).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
