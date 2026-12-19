import { Router } from 'express';
import { USER_ROLES } from '@dukaango/shared-constants';
import { authenticate, authorizeRoles, optionalAuthenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { VendorListing } from '../../models/VendorListing.js';
import * as shopController from './shop.controller.js';

const router = Router();

router.get('/nearby', shopController.getNearbyShops);
router.get(
  '/my-shops',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  shopController.getMyShops
);
router.post(
  '/',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  shopController.createShop
);
router.get('/:id', optionalAuthenticate, shopController.getShopById);
router.get(
  '/:id/products',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    await shopController.getShopById(
      { ...req, params: req.params },
      { status: () => ({ json: () => {} }) },
      (err) => {
        if (err) throw err;
      }
    );
    const listings = await VendorListing.find({
      shopId: req.params.id,
      listingStatus: 'ACTIVE',
    })
      .populate('productId', 'name brand variant packageSize unit barcode images')
      .sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: { listings } });
  })
);
router.patch(
  '/:id',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  shopController.updateShop
);
router.patch(
  '/:id/approval',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  shopController.approveShop
);

export default router;
