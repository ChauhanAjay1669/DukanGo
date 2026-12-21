import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from './connection.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Shop } from '../models/Shop.js';
import { Product } from '../models/Product.js';
import { ProductBarcode } from '../models/ProductBarcode.js';
import { VendorListing } from '../models/VendorListing.js';

async function seed() {
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to run dev seed script in production!');
  }

  await connectDatabase();

  const passwordHash = await bcrypt.hash('Password@123', 10);

  const admin = await User.findOneAndUpdate(
    { phone: '+919999999999' },
    { name: 'DukaanGo Admin', phone: '+919999999999', passwordHash, role: 'ADMIN', isPhoneVerified: true },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { phone: '+919999999998' },
    { name: 'DukaanGo Super Admin', phone: '+919999999998', passwordHash, role: 'SUPER_ADMIN', isPhoneVerified: true },
    { upsert: true, new: true }
  );

  const vendorA = await User.findOneAndUpdate(
    { phone: '+919876543210' },
    { name: 'Ramesh Gupta', phone: '+919876543210', passwordHash, role: 'VENDOR', isPhoneVerified: true },
    { upsert: true, new: true }
  );

  const vendorB = await User.findOneAndUpdate(
    { phone: '+919876543211' },
    { name: 'Suresh Patel', phone: '+919876543211', passwordHash, role: 'VENDOR', isPhoneVerified: true },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { phone: '+919876543212' },
    { name: 'Priya Customer', phone: '+919876543212', passwordHash, role: 'CUSTOMER', isPhoneVerified: true },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { phone: '+919876543213' },
    { name: 'Vikram Rider', phone: '+919876543213', passwordHash, role: 'DELIVERY_PARTNER', isPhoneVerified: true },
    { upsert: true, new: true }
  );

  const dairyCat = await Category.findOneAndUpdate(
    { slug: 'dairy' },
    { name: 'Dairy', slug: 'dairy', sortOrder: 1 },
    { upsert: true, new: true }
  );

  await Category.findOneAndUpdate(
    { slug: 'grocery' },
    { name: 'Grocery', slug: 'grocery', sortOrder: 2 },
    { upsert: true, new: true }
  );

  const shopA = await Shop.findOneAndUpdate(
    { slug: 'gupta-dairy-indore' },
    {
      ownerId: vendorA._id,
      name: 'Gupta Dairy & Kirana',
      slug: 'gupta-dairy-indore',
      phone: '+919876543210',
      categories: ['dairy', 'grocery'],
      address: { line1: '12 MG Road', city: 'Indore', state: 'Madhya Pradesh', pincode: '452001' },
      location: { type: 'Point', coordinates: [75.8577, 22.7196] },
      deliveryRadiusKm: 5,
      deliveryConfig: { baseDeliveryFeePaise: 1500, freeDeliveryAbovePaise: 50000 },
      verificationStatus: 'APPROVED',
      isOpenNow: true,
    },
    { upsert: true, new: true }
  );

  const shopB = await Shop.findOneAndUpdate(
    { slug: 'patel-supermart-indore' },
    {
      ownerId: vendorB._id,
      name: 'Patel Supermart',
      slug: 'patel-supermart-indore',
      phone: '+919876543211',
      categories: ['dairy', 'grocery'],
      address: { line1: '45 Palasia Square', city: 'Indore', state: 'Madhya Pradesh', pincode: '452001' },
      location: { type: 'Point', coordinates: [75.859, 22.7205] },
      deliveryRadiusKm: 5,
      deliveryConfig: { baseDeliveryFeePaise: 1000, freeDeliveryAbovePaise: 40000 },
      verificationStatus: 'APPROVED',
      isOpenNow: true,
    },
    { upsert: true, new: true }
  );

  const milk = await Product.findOneAndUpdate(
    { barcode: '8901262010016' },
    {
      name: 'Amul Taaza Milk',
      normalizedName: 'amul taaza milk',
      brand: 'Amul',
      categoryId: dairyCat._id,
      variant: 'Taaza',
      packageSize: '500',
      unit: 'ml',
      barcode: '8901262010016',
      searchKeywords: ['amul', 'taaza', 'milk', '500 ml'],
      verificationStatus: 'VERIFIED',
      createdBy: admin._id,
    },
    { upsert: true, new: true }
  );

  await ProductBarcode.findOneAndUpdate(
    { barcode: '8901262010016' },
    {
      barcode: '8901262010016',
      format: 'EAN_13',
      productId: milk._id,
      verificationStatus: 'VERIFIED',
      createdBy: admin._id,
    },
    { upsert: true, new: true }
  );

  await VendorListing.findOneAndUpdate(
    { shopId: shopA._id, productId: milk._id },
    { shopId: shopA._id, productId: milk._id, sellingPricePaise: 2800, mrpPaise: 2900, stockQuantity: 50, unit: 'ml' },
    { upsert: true, new: true }
  );

  await VendorListing.findOneAndUpdate(
    { shopId: shopB._id, productId: milk._id },
    { shopId: shopB._id, productId: milk._id, sellingPricePaise: 2700, mrpPaise: 2900, stockQuantity: 20, unit: 'ml' },
    { upsert: true, new: true }
  );

  console.log('DukaanGo dev seed complete! Demo password for all accounts: Password@123');
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
