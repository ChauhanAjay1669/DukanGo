import { Product } from '../../models/Product.js';
import { Shop, SHOP_VERIFICATION_STATUS } from '../../models/Shop.js';
import { VendorListing } from '../../models/VendorListing.js';
import { AppError } from '../../utils/AppError.js';

export async function compareProductPrices({
  productId,
  lat,
  lng,
  radiusKm = 10,
  sort = 'final_price',
  includeOutOfStock = false,
}) {
  const product = await Product.findOne({ _id: productId, isDeleted: false }).populate(
    'categoryId',
    'name slug'
  );
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  // Find nearby approved & open shops that can deliver to (lat, lng)
  const nearbyShops = await Shop.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceMeters',
        maxDistance: radiusKm * 1000,
        spherical: true,
        query: {
          verificationStatus: SHOP_VERIFICATION_STATUS.APPROVED,
          isOpenNow: true,
          isDeleted: false,
        },
      },
    },
    {
      $addFields: {
        distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
      },
    },
    {
      $match: {
        $expr: { $lte: ['$distanceKm', '$deliveryRadiusKm'] },
      },
    },
  ]);

  if (nearbyShops.length === 0) {
    return { product, offers: [] };
  }

  const shopMap = new Map(nearbyShops.map((s) => [s._id.toString(), s]));
  const shopIds = nearbyShops.map((s) => s._id);

  const listingQuery = {
    productId: product._id,
    shopId: { $in: shopIds },
    listingStatus: 'ACTIVE',
  };
  if (!includeOutOfStock) {
    listingQuery.stockQuantity = { $gt: 0 };
  }

  const listings = await VendorListing.find(listingQuery);

  const offers = listings.map((listing) => {
    const shop = shopMap.get(listing.shopId.toString());
    const effectivePricePaise =
      listing.clearancePricePaise ??
      listing.offerPricePaise ??
      listing.sellingPricePaise;

    const baseFee = shop.deliveryConfig?.baseDeliveryFeePaise ?? 0;
    const freeAbove = shop.deliveryConfig?.freeDeliveryAbovePaise ?? 0;
    const deliveryFeePaise =
      freeAbove > 0 && effectivePricePaise >= freeAbove ? 0 : baseFee;

    const finalPayablePaise = effectivePricePaise + deliveryFeePaise;

    return {
      listingId: listing._id,
      shopId: shop._id,
      shopName: shop.name,
      distanceKm: shop.distanceKm,
      sellingPricePaise: listing.sellingPricePaise,
      mrpPaise: listing.mrpPaise,
      offerPricePaise: listing.offerPricePaise,
      clearancePricePaise: listing.clearancePricePaise,
      expiryDate: listing.expiryDate,
      bulkTiers: listing.bulkTiers || [],
      effectivePricePaise,
      deliveryFeePaise,
      finalPayablePaise,
      stockQuantity: listing.stockQuantity,
      availability: listing.availability,
      lastPriceUpdatedAt: listing.lastPriceUpdatedAt,
      lastStockUpdatedAt: listing.lastStockUpdatedAt,
    };
  });

  offers.sort((a, b) => {
    if (sort === 'item_price') return a.effectivePricePaise - b.effectivePricePaise;
    if (sort === 'distance') return a.distanceKm - b.distanceKm;
    return a.finalPayablePaise - b.finalPayablePaise;
  });

  return { product, offers };
}

export async function searchAndCompareProducts({
  q,
  lat,
  lng,
  radiusKm = 10,
  limit = 20,
  includeOutOfStock = false,
}) {
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const products = await Product.find({
    isDeleted: false,
    $or: [{ name: regex }, { brand: regex }, { searchKeywords: regex }, { barcode: q }],
  })
    .limit(limit)
    .populate('categoryId', 'name slug');

  const results = [];
  for (const product of products) {
    const comparison = await compareProductPrices({
      productId: product._id,
      lat,
      lng,
      radiusKm,
      sort: 'final_price',
      includeOutOfStock,
    });

    if (comparison.offers.length > 0) {
      results.push({
        product,
        shopCount: comparison.offers.length,
        lowestItemPricePaise: Math.min(...comparison.offers.map((o) => o.effectivePricePaise)),
        lowestFinalPayablePaise: comparison.offers[0].finalPayablePaise,
        offers: comparison.offers,
      });
    }
  }

  return results;
}
