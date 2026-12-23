import { Category } from '../../models/Category.js';
import { Product, PRODUCT_STATUS } from '../../models/Product.js';
import { Shop, SHOP_VERIFICATION_STATUS } from '../../models/Shop.js';
import { VendorListing } from '../../models/VendorListing.js';
import { AppError } from '../../utils/AppError.js';

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sortOffers(offers, sort) {
  return offers.sort((a, b) => {
    const aInStock = a.stockQuantity > 0 ? 0 : 1;
    const bInStock = b.stockQuantity > 0 ? 0 : 1;
    if (aInStock !== bInStock) return aInStock - bInStock;
    if (sort === 'item_price' && a.effectivePricePaise !== b.effectivePricePaise) {
      return a.effectivePricePaise - b.effectivePricePaise;
    }
    if (sort === 'distance' && a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return a.finalPayablePaise - b.finalPayablePaise;
  });
}

export async function compareProductPrices({
  productId,
  lat,
  lng,
  radiusKm = 10,
  sort = 'final_price',
  includeOutOfStock = false,
}) {
  const product = await Product.findOne({
    _id: productId,
    isDeleted: false,
    productStatus: PRODUCT_STATUS.ACTIVE,
  }).populate('categoryId', 'name slug');
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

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
      ratingAverage: shop.ratingAverage ?? 0,
      ratingCount: shop.ratingCount ?? 0,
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

  sortOffers(offers, sort);

  return { product, offers };
}

export async function searchAndCompareProducts({
  q,
  lat,
  lng,
  radiusKm = 10,
  limit = 20,
  sort = 'final_price',
  includeOutOfStock = false,
}) {
  const query = String(q || '').trim();
  const tokens = query.split(/\s+/).filter(Boolean);

  const tokenConditions = await Promise.all(
    tokens.map(async (token) => {
      const regex = new RegExp(escapeRegExp(token), 'i');
      const matchingCategories = await Category.find({
        isActive: true,
        $or: [{ name: regex }, { slug: regex }],
      })
        .select('_id')
        .lean();
      const categoryIds = matchingCategories.map((category) => category._id);
      return {
        $or: [
          { name: regex },
          { brand: regex },
          { searchKeywords: regex },
          ...(categoryIds.length > 0
            ? [{ categoryId: { $in: categoryIds } }, { subcategoryId: { $in: categoryIds } }]
            : []),
        ],
      };
    })
  );

  const products = await Product.find({
    isDeleted: false,
    productStatus: PRODUCT_STATUS.ACTIVE,
    $or: [
      { barcode: query },
      { gtin: query },
      ...(tokenConditions.length > 0 ? [{ $and: tokenConditions }] : []),
    ],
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
      sort,
      includeOutOfStock,
    });

    if (comparison.offers.length > 0) {
      const inStockOffers = comparison.offers.filter((o) => o.stockQuantity > 0);
      const pricePool = inStockOffers.length > 0 ? inStockOffers : comparison.offers;
      results.push({
        product,
        shopCount: comparison.offers.length,
        lowestItemPricePaise: Math.min(...pricePool.map((o) => o.effectivePricePaise)),
        lowestFinalPayablePaise: Math.min(...pricePool.map((o) => o.finalPayablePaise)),
        offers: comparison.offers,
      });
    }
  }

  results.sort((a, b) => {
    const aHasStock = a.offers.some((o) => o.stockQuantity > 0) ? 0 : 1;
    const bHasStock = b.offers.some((o) => o.stockQuantity > 0) ? 0 : 1;
    if (aHasStock !== bHasStock) return aHasStock - bHasStock;
    return a.lowestFinalPayablePaise - b.lowestFinalPayablePaise;
  });

  return results;
}
