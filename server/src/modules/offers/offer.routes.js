import { Router } from 'express';
import { z } from 'zod';
import { USER_ROLES } from '@dukaango/shared-constants';
import { PriceOffer } from '../../models/PriceOffer.js';
import { Shop } from '../../models/Shop.js';
import { VendorListing } from '../../models/VendorListing.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(authenticate);

// Customer proposes a bargain / bulk / near-expiry price
router.post(
  '/',
  authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        listingId: z.string().min(1),
        quantity: z.number().int().min(1).max(1000),
        proposedUnitPricePaise: z.number().int().min(1),
        reason: z.enum(['BULK_PURCHASE', 'NEAR_EXPIRY', 'BARGAIN', 'OTHER']).default('BARGAIN'),
        customerNote: z.string().trim().max(250).default(''),
      })
      .parse(req.body);

    const listing = await VendorListing.findById(input.listingId);
    if (!listing || listing.listingStatus !== 'ACTIVE') {
      throw new AppError('Listing is unavailable', 404, 'LISTING_UNAVAILABLE');
    }
    if (listing.stockQuantity < input.quantity) {
      throw new AppError('Requested quantity exceeds available stock', 400, 'INSUFFICIENT_STOCK');
    }

    const basePrice =
      listing.clearancePricePaise ?? listing.offerPricePaise ?? listing.sellingPricePaise;

    const offer = await PriceOffer.create({
      customerId: req.user._id,
      shopId: listing.shopId,
      listingId: listing._id,
      productId: listing.productId,
      quantity: input.quantity,
      originalUnitPricePaise: basePrice,
      proposedUnitPricePaise: input.proposedUnitPricePaise,
      reason: input.reason,
      customerNote: input.customerNote,
    });

    res.status(201).json({ success: true, data: { offer } });
  })
);

// Customer views their offers
router.get(
  '/my',
  authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const offers = await PriceOffer.find({ customerId: req.user._id })
      .populate('shopId', 'name')
      .populate('productId', 'name brand packageSize unit')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { offers } });
  })
);

// Vendor views incoming offers for their shop
router.get(
  '/shop/:shopId',
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const shop = await Shop.findById(req.params.shopId);
    if (!shop) {
      throw new AppError('Shop not found', 404, 'SHOP_NOT_FOUND');
    }
    if (req.user.role !== USER_ROLES.ADMIN && !shop.ownerId.equals(req.user._id)) {
      throw new AppError('You do not own this shop', 403, 'FORBIDDEN');
    }

    const offers = await PriceOffer.find({ shopId: shop._id })
      .populate('customerId', 'name phone')
      .populate('productId', 'name brand packageSize unit')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { offers } });
  })
);

// Vendor accepts, counters, or rejects an offer
router.patch(
  '/:id/respond',
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        action: z.enum(['ACCEPT', 'COUNTER', 'REJECT']),
        counterUnitPricePaise: z.number().int().min(1).optional(),
        vendorNote: z.string().trim().max(250).default(''),
      })
      .parse(req.body);

    const offer = await PriceOffer.findById(req.params.id).populate('shopId', 'ownerId');
    if (!offer) {
      throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
    }
    if (req.user.role !== USER_ROLES.ADMIN && !offer.shopId.ownerId.equals(req.user._id)) {
      throw new AppError('You do not own this shop', 403, 'FORBIDDEN');
    }
    if (offer.status !== 'PENDING') {
      throw new AppError('Offer has already been responded to', 400, 'INVALID_OFFER_STATE');
    }

    if (input.action === 'ACCEPT') {
      offer.status = 'ACCEPTED';
      offer.agreedUnitPricePaise = offer.proposedUnitPricePaise;
      offer.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
    } else if (input.action === 'COUNTER') {
      if (!input.counterUnitPricePaise) {
        throw new AppError('counterUnitPricePaise is required for COUNTER', 400, 'COUNTER_REQUIRED');
      }
      offer.status = 'COUNTERED';
      offer.counterUnitPricePaise = input.counterUnitPricePaise;
    } else {
      offer.status = 'REJECTED';
    }

    offer.vendorNote = input.vendorNote;
    await offer.save();

    res.status(200).json({ success: true, data: { offer } });
  })
);

// Customer accepts vendor's counter-offer
router.patch(
  '/:id/accept-counter',
  authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const offer = await PriceOffer.findById(req.params.id);
    if (!offer || !offer.customerId.equals(req.user._id)) {
      throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
    }
    if (offer.status !== 'COUNTERED' || !offer.counterUnitPricePaise) {
      throw new AppError('No counter-offer to accept', 400, 'INVALID_OFFER_STATE');
    }

    offer.status = 'ACCEPTED';
    offer.agreedUnitPricePaise = offer.counterUnitPricePaise;
    offer.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
    await offer.save();

    res.status(200).json({ success: true, data: { offer } });
  })
);

export default router;
