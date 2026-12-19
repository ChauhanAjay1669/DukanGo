import { USER_ROLES } from '@dukaango/shared-constants';
import { Shop, SHOP_VERIFICATION_STATUS } from '../../models/Shop.js';
import { Product } from '../../models/Product.js';
import { StockAlert } from '../../models/StockAlert.js';
import { VendorListing } from '../../models/VendorListing.js';
import { AppError } from '../../utils/AppError.js';

async function assertShopOwnership(shopId, user) {
  const shop = await Shop.findOne({ _id: shopId, isDeleted: false });
  if (!shop) {
    throw new AppError('Shop not found', 404, 'SHOP_NOT_FOUND');
  }
  if (user.role !== USER_ROLES.ADMIN && !shop.ownerId.equals(user._id)) {
    throw new AppError('You do not own this shop', 403, 'FORBIDDEN');
  }
  return shop;
}

export async function createVendorListing(user, input) {
  const shop = await assertShopOwnership(input.shopId, user);
  if (shop.verificationStatus !== SHOP_VERIFICATION_STATUS.APPROVED && user.role !== USER_ROLES.ADMIN) {
    throw new AppError('Shop must be approved before adding listings', 403, 'SHOP_NOT_APPROVED');
  }

  const product = await Product.findOne({ _id: input.productId, isDeleted: false });
  if (!product) {
    throw new AppError('Central product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const existing = await VendorListing.findOne({
    shopId: input.shopId,
    productId: input.productId,
  });
  if (existing) {
    throw new AppError(
      'This shop already has a listing for this product. Update price or stock instead.',
      409,
      'LISTING_EXISTS',
      { listingId: existing._id }
    );
  }

  const listing = await VendorListing.create({
    shopId: input.shopId,
    productId: input.productId,
    sellingPricePaise: input.sellingPricePaise,
    mrpPaise: input.mrpPaise ?? null,
    offerPricePaise: input.offerPricePaise ?? null,
    clearancePricePaise: input.clearancePricePaise ?? null,
    expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
    bulkTiers: input.bulkTiers || [],
    stockQuantity: input.stockQuantity,
    lowStockThreshold: input.lowStockThreshold ?? 5,
    unit: input.unit || product.unit,
    listingStatus: input.listingStatus || 'ACTIVE',
  });

  return listing;
}

export async function getShopListings(user, { shopId, filter }) {
  await assertShopOwnership(shopId, user);

  const query = { shopId };
  if (filter === 'low_stock') {
    query.availability = 'LOW_STOCK';
  } else if (filter === 'out_of_stock') {
    query.availability = 'OUT_OF_STOCK';
  }

  return VendorListing.find(query)
    .populate('productId', 'name brand variant packageSize unit barcode images')
    .sort({ updatedAt: -1 });
}

export async function updateVendorListing(listingId, user, updates) {
  const listing = await VendorListing.findById(listingId);
  if (!listing) {
    throw new AppError('Listing not found', 404, 'LISTING_NOT_FOUND');
  }
  await assertShopOwnership(listing.shopId, user);

  const previousStock = listing.stockQuantity;
  if (updates.sellingPricePaise !== undefined) {
    listing.sellingPricePaise = updates.sellingPricePaise;
    listing.lastPriceUpdatedAt = new Date();
  }
  if (updates.mrpPaise !== undefined) listing.mrpPaise = updates.mrpPaise;
  if (updates.offerPricePaise !== undefined) {
    listing.offerPricePaise = updates.offerPricePaise;
    listing.lastPriceUpdatedAt = new Date();
  }
  if (updates.clearancePricePaise !== undefined) {
    listing.clearancePricePaise = updates.clearancePricePaise;
    listing.lastPriceUpdatedAt = new Date();
  }
  if (updates.expiryDate !== undefined) {
    listing.expiryDate = updates.expiryDate ? new Date(updates.expiryDate) : null;
  }
  if (updates.bulkTiers !== undefined) {
    listing.bulkTiers = updates.bulkTiers;
  }
  if (updates.stockQuantity !== undefined) {
    listing.stockQuantity = updates.stockQuantity;
    listing.lastStockUpdatedAt = new Date();
  }
  if (updates.lowStockThreshold !== undefined) {
    listing.lowStockThreshold = updates.lowStockThreshold;
  }
  if (updates.listingStatus !== undefined) {
    listing.listingStatus = updates.listingStatus;
  }

  await listing.save();

  if (previousStock <= 0 && listing.stockQuantity > 0) {
    await StockAlert.updateMany(
      { listingId: listing._id, status: 'ACTIVE' },
      { status: 'NOTIFIED', notifiedAt: new Date() }
    );
  }

  return listing;
}

export async function bulkUpsertListings(user, { shopId, items }) {
  const shop = await assertShopOwnership(shopId, user);
  if (shop.verificationStatus !== SHOP_VERIFICATION_STATUS.APPROVED && user.role !== USER_ROLES.ADMIN) {
    throw new AppError('Shop must be approved before adding listings', 403, 'SHOP_NOT_APPROVED');
  }

  const results = [];
  for (const item of items) {
    const product = await Product.findOne({ _id: item.productId, isDeleted: false });
    if (!product) {
      results.push({ productId: item.productId, status: 'FAILED', reason: 'PRODUCT_NOT_FOUND' });
      continue;
    }

    let listing = await VendorListing.findOne({ shopId, productId: item.productId });
    if (listing) {
      listing.sellingPricePaise = item.sellingPricePaise;
      if (item.mrpPaise !== undefined) listing.mrpPaise = item.mrpPaise;
      if (item.offerPricePaise !== undefined) listing.offerPricePaise = item.offerPricePaise;
      listing.stockQuantity = item.stockQuantity;
      listing.lastPriceUpdatedAt = new Date();
      listing.lastStockUpdatedAt = new Date();
      await listing.save();
      results.push({ productId: item.productId, listingId: listing._id, status: 'UPDATED' });
    } else {
      listing = await VendorListing.create({
        shopId,
        productId: item.productId,
        sellingPricePaise: item.sellingPricePaise,
        mrpPaise: item.mrpPaise ?? null,
        offerPricePaise: item.offerPricePaise ?? null,
        stockQuantity: item.stockQuantity,
        unit: item.unit || product.unit,
      });
      results.push({ productId: item.productId, listingId: listing._id, status: 'CREATED' });
    }
  }

  return results;
}
