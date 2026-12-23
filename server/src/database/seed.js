import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from './connection.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Shop } from '../models/Shop.js';
import { Product } from '../models/Product.js';
import { ProductBarcode } from '../models/ProductBarcode.js';
import { VendorListing } from '../models/VendorListing.js';

const CATEGORIES = [
  { name: 'Dairy', slug: 'dairy', icon: 'milk', sortOrder: 1 },
  { name: 'Grocery', slug: 'grocery', icon: 'shopping-basket', sortOrder: 2 },
  { name: 'Snacks', slug: 'snacks', icon: 'cookie', sortOrder: 3 },
  { name: 'Beverages', slug: 'beverages', icon: 'cup-soda', sortOrder: 4 },
  { name: 'Household', slug: 'household', icon: 'spray-can', sortOrder: 5 },
];

// Prices are in paise. listings: [shopA, shopB] with different price/stock
// so price comparison has something real to show.
const PRODUCTS = [
  {
    name: 'Amul Taaza Milk',
    brand: 'Amul',
    category: 'dairy',
    variant: 'Taaza',
    packageSize: '500',
    unit: 'ml',
    barcode: '8901262010016',
    image: '/product-images/milk.svg',
    description: 'Fresh toned milk, 500 ml pouch.',
    searchKeywords: ['amul', 'taaza', 'milk', 'doodh', '500 ml', 'dairy'],
    listings: [
      { sellingPricePaise: 2800, mrpPaise: 2900, stockQuantity: 50 },
      { sellingPricePaise: 2700, mrpPaise: 2900, stockQuantity: 20 },
    ],
  },
  {
    name: 'Aashirvaad Atta',
    brand: 'Aashirvaad',
    category: 'grocery',
    variant: 'Whole Wheat',
    packageSize: '5',
    unit: 'kg',
    image: '/product-images/atta.svg',
    description: 'Whole wheat atta for soft rotis, 5 kg pack.',
    searchKeywords: ['aashirvaad', 'atta', 'aata', 'flour', 'wheat', '5 kg', 'grocery'],
    listings: [
      { sellingPricePaise: 24500, mrpPaise: 27500, stockQuantity: 30 },
      { sellingPricePaise: 23900, mrpPaise: 27500, stockQuantity: 25 },
    ],
  },
  {
    name: 'Basmati Rice',
    brand: 'India Gate',
    category: 'grocery',
    variant: 'Classic',
    packageSize: '1',
    unit: 'kg',
    image: '/product-images/rice.svg',
    description: 'Long-grain basmati rice, 1 kg pack.',
    searchKeywords: ['basmati', 'rice', 'chawal', 'india gate', '1 kg', 'grocery'],
    listings: [
      { sellingPricePaise: 14500, mrpPaise: 16500, stockQuantity: 40 },
      { sellingPricePaise: 13900, mrpPaise: 16500, stockQuantity: 35 },
    ],
  },
  {
    name: 'Sugar',
    brand: 'Madhur',
    category: 'grocery',
    variant: 'Refined',
    packageSize: '1',
    unit: 'kg',
    image: '/product-images/sugar.svg',
    description: 'Refined sugar, 1 kg pack.',
    searchKeywords: ['sugar', 'cheeni', 'chini', 'madhur', '1 kg', 'grocery'],
    listings: [
      { sellingPricePaise: 4500, mrpPaise: 4800, stockQuantity: 60 },
      { sellingPricePaise: 4300, mrpPaise: 4800, stockQuantity: 55 },
    ],
  },
  {
    name: 'Sunflower Oil',
    brand: 'Fortune',
    category: 'grocery',
    variant: 'Sunlite',
    packageSize: '1',
    unit: 'litre',
    image: '/product-images/oil.svg',
    description: 'Light sunflower cooking oil, 1 litre.',
    searchKeywords: ['sunflower', 'oil', 'tel', 'fortune', 'cooking oil', '1 litre', 'grocery'],
    listings: [
      { sellingPricePaise: 13500, mrpPaise: 15500, stockQuantity: 30 },
      { sellingPricePaise: 12900, mrpPaise: 15500, stockQuantity: 28 },
    ],
  },
  {
    name: 'Bread',
    brand: 'Britannia',
    category: 'grocery',
    variant: 'White',
    packageSize: '400',
    unit: 'gram',
    image: '/product-images/bread.svg',
    description: 'Soft white bread, 400 g loaf.',
    searchKeywords: ['bread', 'double roti', 'britannia', '400 gram', 'grocery'],
    listings: [
      { sellingPricePaise: 3000, mrpPaise: 3200, stockQuantity: 24 },
      { sellingPricePaise: 2900, mrpPaise: 3200, stockQuantity: 18 },
    ],
  },
  {
    name: 'Paneer',
    brand: 'Amul',
    category: 'dairy',
    variant: 'Fresh',
    packageSize: '200',
    unit: 'gram',
    image: '/product-images/paneer.svg',
    description: 'Fresh paneer block, 200 g.',
    searchKeywords: ['paneer', 'amul', 'cottage cheese', '200 gram', 'dairy'],
    listings: [
      { sellingPricePaise: 9500, mrpPaise: 10500, stockQuantity: 20 },
      { sellingPricePaise: 9200, mrpPaise: 10500, stockQuantity: 15 },
    ],
  },
  {
    name: 'Eggs',
    brand: 'Farm Fresh',
    category: 'dairy',
    variant: 'White',
    packageSize: '12',
    unit: 'piece',
    image: '/product-images/eggs.svg',
    description: 'Farm fresh eggs, pack of 12.',
    searchKeywords: ['eggs', 'egg', 'anda', 'ande', '12 piece', 'dairy'],
    listings: [
      { sellingPricePaise: 8400, mrpPaise: 9600, stockQuantity: 30 },
      { sellingPricePaise: 8000, mrpPaise: 9600, stockQuantity: 25 },
    ],
  },
  {
    name: 'Tea',
    brand: 'Tata Tea',
    category: 'beverages',
    variant: 'Gold',
    packageSize: '250',
    unit: 'gram',
    image: '/product-images/tea.svg',
    description: 'Strong Assam tea leaves, 250 g.',
    searchKeywords: ['tea', 'chai', 'tata tea', 'patti', '250 gram', 'beverages'],
    listings: [
      { sellingPricePaise: 14000, mrpPaise: 16000, stockQuantity: 25 },
      { sellingPricePaise: 13500, mrpPaise: 16000, stockQuantity: 20 },
    ],
  },
  {
    name: 'Biscuits',
    brand: 'Britannia',
    category: 'snacks',
    variant: 'Good Day',
    packageSize: '200',
    unit: 'gram',
    image: '/product-images/biscuits.svg',
    description: 'Crunchy butter biscuits, 200 g packet.',
    searchKeywords: ['biscuits', 'biscuit', 'good day', 'britannia', 'snacks', 'packet'],
    listings: [
      { sellingPricePaise: 3000, mrpPaise: 3500, stockQuantity: 80 },
      { sellingPricePaise: 2800, mrpPaise: 3500, stockQuantity: 65 },
    ],
  },
];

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

  const categoriesBySlug = {};
  for (const category of CATEGORIES) {
    categoriesBySlug[category.slug] = await Category.findOneAndUpdate(
      { slug: category.slug },
      { ...category, isActive: true },
      { upsert: true, new: true }
    );
  }

  const shopCategories = CATEGORIES.map((category) => category.slug);

  const shopA = await Shop.findOneAndUpdate(
    { slug: 'gupta-dairy-indore' },
    {
      ownerId: vendorA._id,
      name: 'Gupta Dairy & Kirana',
      slug: 'gupta-dairy-indore',
      phone: '+919876543210',
      categories: shopCategories,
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
      categories: shopCategories,
      address: { line1: '45 Palasia Square', city: 'Indore', state: 'Madhya Pradesh', pincode: '452001' },
      location: { type: 'Point', coordinates: [75.859, 22.7205] },
      deliveryRadiusKm: 5,
      deliveryConfig: { baseDeliveryFeePaise: 1000, freeDeliveryAbovePaise: 40000 },
      verificationStatus: 'APPROVED',
      isOpenNow: true,
    },
    { upsert: true, new: true }
  );

  const shops = [shopA, shopB];

  for (const item of PRODUCTS) {
    const normalizedName = item.name.toLowerCase();
    // Idempotent identity: barcode when known, else the canonical product
    // identity (name + brand + variant + package size + unit). Re-running
    // the seed updates images/prices instead of duplicating products.
    const filter = item.barcode
      ? { barcode: item.barcode }
      : {
          normalizedName,
          brand: item.brand,
          variant: item.variant,
          packageSize: item.packageSize,
          unit: item.unit,
        };

    const product = await Product.findOneAndUpdate(
      filter,
      {
        $set: {
          name: item.name,
          normalizedName,
          brand: item.brand,
          categoryId: categoriesBySlug[item.category]._id,
          variant: item.variant,
          packageSize: item.packageSize,
          unit: item.unit,
          ...(item.barcode ? { barcode: item.barcode } : {}),
          description: item.description,
          images: [item.image],
          searchKeywords: item.searchKeywords,
          productStatus: 'ACTIVE',
          verificationStatus: 'VERIFIED',
          isDeleted: false,
        },
        $setOnInsert: { createdBy: admin._id },
      },
      { upsert: true, new: true }
    );

    if (item.barcode) {
      await ProductBarcode.findOneAndUpdate(
        { barcode: item.barcode },
        {
          barcode: item.barcode,
          format: 'EAN_13',
          productId: product._id,
          verificationStatus: 'VERIFIED',
          createdBy: admin._id,
        },
        { upsert: true, new: true }
      );
    }

    for (const [index, listing] of item.listings.entries()) {
      await VendorListing.findOneAndUpdate(
        { shopId: shops[index]._id, productId: product._id },
        {
          shopId: shops[index]._id,
          productId: product._id,
          sellingPricePaise: listing.sellingPricePaise,
          mrpPaise: listing.mrpPaise,
          stockQuantity: listing.stockQuantity,
          unit: item.unit,
          availability:
            listing.stockQuantity <= 0
              ? 'OUT_OF_STOCK'
              : listing.stockQuantity <= 5
                ? 'LOW_STOCK'
                : 'IN_STOCK',
          listingStatus: 'ACTIVE',
        },
        { upsert: true, new: true }
      );
    }
  }

  console.log(
    `DukaanGo dev seed complete! ${CATEGORIES.length} categories, ${PRODUCTS.length} products with images, listings at both shops. Demo password for all accounts: Password@123`
  );
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
