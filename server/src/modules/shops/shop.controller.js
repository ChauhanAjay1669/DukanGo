import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createShopSchema,
  updateShopSchema,
  approvalSchema,
  nearbyShopsQuerySchema,
} from './shop.validation.js';
import * as shopService from './shop.service.js';

export const createShop = asyncHandler(async (req, res) => {
  const input = createShopSchema.parse(req.body);
  const shop = await shopService.createShop(req.user._id, input);
  res.status(201).json({ success: true, data: { shop } });
});

export const getNearbyShops = asyncHandler(async (req, res) => {
  const query = nearbyShopsQuerySchema.parse(req.query);
  const shops = await shopService.findNearbyShops(query);
  res.status(200).json({ success: true, data: { shops, count: shops.length } });
});

export const getMyShops = asyncHandler(async (req, res) => {
  const shops = await shopService.getVendorShops(req.user._id);
  res.status(200).json({ success: true, data: { shops } });
});

export const getShopById = asyncHandler(async (req, res) => {
  const shop = await shopService.getShopById(req.params.id, req.user);
  res.status(200).json({ success: true, data: { shop } });
});

export const updateShop = asyncHandler(async (req, res) => {
  const updates = updateShopSchema.parse(req.body);
  const shop = await shopService.updateShop(req.params.id, req.user, updates);
  res.status(200).json({ success: true, data: { shop } });
});

export const approveShop = asyncHandler(async (req, res) => {
  const input = approvalSchema.parse(req.body);
  const shop = await shopService.setShopApproval(req.params.id, input);
  res.status(200).json({ success: true, data: { shop } });
});
