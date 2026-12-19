import { Router } from 'express';
import { z } from 'zod';
import { USER_ROLES } from '@dukaango/shared-constants';
import { StockAlert } from '../../models/StockAlert.js';
import { VendorListing } from '../../models/VendorListing.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(authenticate, authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN));

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { listingId } = z.object({ listingId: z.string().min(1) }).parse(req.body);
    const listing = await VendorListing.findById(listingId);
    if (!listing) {
      throw new AppError('Listing not found', 404, 'LISTING_NOT_FOUND');
    }

    const alert = await StockAlert.findOneAndUpdate(
      { customerId: req.user._id, listingId: listing._id },
      {
        customerId: req.user._id,
        listingId: listing._id,
        shopId: listing.shopId,
        productId: listing.productId,
        status: listing.stockQuantity > 0 ? 'NOTIFIED' : 'ACTIVE',
        ...(listing.stockQuantity > 0 ? { notifiedAt: new Date() } : { notifiedAt: null }),
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ success: true, data: { alert } });
  })
);

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const alerts = await StockAlert.find({ customerId: req.user._id })
      .populate('shopId', 'name')
      .populate('productId', 'name brand packageSize unit')
      .populate('listingId', 'stockQuantity availability sellingPricePaise')
      .sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: { alerts } });
  })
);

export default router;
