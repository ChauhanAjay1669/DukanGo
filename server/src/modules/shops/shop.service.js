import crypto from 'crypto';
import { SHOP_VERIFICATION_STATUS, Shop } from '../../models/Shop.js';
import { AppError } from '../../utils/AppError.js';
import { USER_ROLES } from '@dukaango/shared-constants';

function buildSlug(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'shop'}-${suffix}`;
}

export async function createShop(ownerId, input) {
  const shop = await Shop.create({
    ownerId,
    name: input.name,
    slug: buildSlug(input.name),
    description: input.description || '',
    phone: input.phone,
    businessModel: input.businessModel,
    categories: input.categories.map((c) => c.toLowerCase()),
    address: input.address,
    location: {
      type: 'Point',
      coordinates: [input.location.longitude, input.location.latitude],
    },
    deliveryRadiusKm: input.deliveryRadiusKm,
    ...(input.deliveryConfig ? { deliveryConfig: input.deliveryConfig } : {}),
    ...(input.openingHours ? { openingHours: input.openingHours } : {}),
    isGstRegistered: input.isGstRegistered,
    ...(input.gstNumber ? { gstNumber: input.gstNumber } : {}),
    verificationStatus: SHOP_VERIFICATION_STATUS.PENDING,
  });

  return shop;
}

export async function findNearbyShops({ lat, lng, radiusKm, category, search, page, limit }) {
  const maxDistanceMeters = radiusKm * 1000;
  const matchStage = {
    verificationStatus: SHOP_VERIFICATION_STATUS.APPROVED,
    isDeleted: false,
  };

  if (category) {
    matchStage.categories = category.toLowerCase();
  }

  if (search) {
    matchStage.name = { $regex: search, $options: 'i' };
  }

  const pipeline = [
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceMeters',
        maxDistance: maxDistanceMeters,
        spherical: true,
        query: matchStage,
      },
    },
    {
      $addFields: {
        distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
      },
    },
    // Verify each shop's own delivery radius covers the customer location
    {
      $match: {
        $expr: { $lte: ['$distanceKm', '$deliveryRadiusKm'] },
      },
    },
    { $skip: (page - 1) * limit },
    { $limit: limit },
  ];

  const shops = await Shop.aggregate(pipeline);
  return shops;
}

export async function getVendorShops(ownerId) {
  return Shop.find({ ownerId, isDeleted: false }).sort({ createdAt: -1 });
}

export async function getShopById(shopId, requester) {
  const shop = await Shop.findOne({ _id: shopId, isDeleted: false });
  if (!shop) {
    throw new AppError('Shop not found', 404, 'SHOP_NOT_FOUND');
  }

  const isOwner = requester && shop.ownerId.equals(requester._id);
  const isAdmin = requester && requester.role === USER_ROLES.ADMIN;

  if (shop.verificationStatus !== SHOP_VERIFICATION_STATUS.APPROVED && !isOwner && !isAdmin) {
    throw new AppError('Shop is not available', 404, 'SHOP_NOT_FOUND');
  }

  return shop;
}

export async function updateShop(shopId, requester, updates) {
  const shop = await Shop.findOne({ _id: shopId, isDeleted: false });
  if (!shop) {
    throw new AppError('Shop not found', 404, 'SHOP_NOT_FOUND');
  }

  const isOwner = shop.ownerId.equals(requester._id);
  const isAdmin = requester.role === USER_ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to update this shop', 403, 'FORBIDDEN');
  }

  if (updates.name !== undefined) shop.name = updates.name;
  if (updates.description !== undefined) shop.description = updates.description;
  if (updates.categories !== undefined) {
    shop.categories = updates.categories.map((c) => c.toLowerCase());
  }
  if (updates.deliveryRadiusKm !== undefined) shop.deliveryRadiusKm = updates.deliveryRadiusKm;
  if (updates.isOpenNow !== undefined) shop.isOpenNow = updates.isOpenNow;
  if (updates.openingHours !== undefined) shop.openingHours = updates.openingHours;
  if (updates.deliveryConfig !== undefined) {
    shop.deliveryConfig = { ...shop.deliveryConfig.toObject(), ...updates.deliveryConfig };
  }

  await shop.save();
  return shop;
}

export async function setShopApproval(shopId, { status, rejectionReason }) {
  const shop = await Shop.findOne({ _id: shopId, isDeleted: false });
  if (!shop) {
    throw new AppError('Shop not found', 404, 'SHOP_NOT_FOUND');
  }

  shop.verificationStatus = status;
  shop.rejectionReason = status === SHOP_VERIFICATION_STATUS.REJECTED ? rejectionReason || '' : undefined;
  await shop.save();
  return shop;
}
