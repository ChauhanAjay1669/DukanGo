import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { logger } from '../config/logger.js';

export async function ensureBootstrapData() {
  const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'Password@123';
  const defaultHash = await bcrypt.hash(defaultPassword, 10);

  const accounts = [
    { name: 'DukaanGo Admin', phone: '+919999999999', role: 'ADMIN' },
    { name: 'DukaanGo Super Admin', phone: '+919999999998', role: 'SUPER_ADMIN' },
  ];

  for (const acc of accounts) {
    const exists = await User.findOne({ phone: acc.phone });
    if (!exists) {
      await User.create({
        name: acc.name,
        phone: acc.phone,
        passwordHash: defaultHash,
        role: acc.role,
        isPhoneVerified: true,
        isActive: true,
      });
      logger.info(`Bootstrap account created: ${acc.role} (${acc.phone})`);
    }
  }

  const defaultCategories = [
    { name: 'Dairy', slug: 'dairy', icon: 'milk', sortOrder: 1 },
    { name: 'Grocery', slug: 'grocery', icon: 'shopping-basket', sortOrder: 2 },
    { name: 'Fruits & Vegetables', slug: 'fruits-vegetables', icon: 'apple', sortOrder: 3 },
    { name: 'Bakery', slug: 'bakery', icon: 'croissant', sortOrder: 4 },
    { name: 'Daily Essentials', slug: 'daily-essentials', icon: 'package', sortOrder: 5 },
  ];

  for (const cat of defaultCategories) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }
}
