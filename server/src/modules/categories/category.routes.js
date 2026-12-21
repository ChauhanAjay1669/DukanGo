import { Router } from 'express';
import { z } from 'zod';
import { BUSINESS_MODELS, USER_ROLES } from '@dukaango/shared-constants';
import { Category } from '../../models/Category.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  parentCategoryId: z.string().optional().nullable(),
  businessModel: z.enum(Object.values(BUSINESS_MODELS)).default(BUSINESS_MODELS.PRODUCT_BASED),
  icon: z.string().trim().optional(),
  sortOrder: z.number().int().default(0),
});

const router = Router();

const DEFAULT_CATEGORIES = [
  { name: 'Dairy', slug: 'dairy', icon: 'milk', sortOrder: 1 },
  { name: 'Grocery', slug: 'grocery', icon: 'shopping-basket', sortOrder: 2 },
  { name: 'Fruits & Vegetables', slug: 'fruits-vegetables', icon: 'apple', sortOrder: 3 },
  { name: 'Bakery', slug: 'bakery', icon: 'croissant', sortOrder: 4 },
  { name: 'Daily Essentials', slug: 'daily-essentials', icon: 'package', sortOrder: 5 },
];

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    let categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    if (categories.length === 0) {
      for (const cat of DEFAULT_CATEGORIES) {
        await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
      }
      categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    }
    res.status(200).json({ success: true, data: { categories } });
  })
);

router.post(
  '/',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = createCategorySchema.parse(req.body);
    const slug =
      input.slug ||
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const existing = await Category.findOne({ slug });
    if (existing) {
      throw new AppError('Category with this slug already exists', 409, 'CATEGORY_EXISTS');
    }

    const category = await Category.create({
      ...input,
      slug,
    });

    res.status(201).json({ success: true, data: { category } });
  })
);

export default router;
