import { Router } from 'express';
import { USER_ROLES } from '@dukaango/shared-constants';
import { User } from '../../models/User.js';
import { Shop } from '../../models/Shop.js';
import { Product } from '../../models/Product.js';
import { Order } from '../../models/Order.js';
import { ProductBarcode } from '../../models/ProductBarcode.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();
router.use(authenticate, authorizeRoles(USER_ROLES.ADMIN));

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalShops,
      pendingShops,
      totalProducts,
      barcodeConflicts,
      totalOrders,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: false }),
      Shop.countDocuments({ isDeleted: false }),
      Shop.countDocuments({ verificationStatus: 'PENDING', isDeleted: false }),
      Product.countDocuments({ isDeleted: false }),
      ProductBarcode.countDocuments({ verificationStatus: 'CONFLICT' }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $nin: ['CANCELLED', 'REJECTED', 'PAYMENT_FAILED'] } } },
        { $group: { _id: null, totalRevenuePaise: { $sum: '$totalPaise' } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalShops,
        pendingShops,
        totalProducts,
        barcodeConflicts,
        totalOrders,
        totalRevenuePaise: revenueAgg[0]?.totalRevenuePaise || 0,
      },
    });
  })
);

router.get(
  '/shops',
  asyncHandler(async (req, res) => {
    const filter = { isDeleted: false };
    if (req.query.status) filter.verificationStatus = req.query.status;
    const shops = await Shop.find(filter)
      .populate('ownerId', 'name phone email')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { shops } });
  })
);

router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const users = await User.find({ isDeleted: false }).sort({ createdAt: -1 }).limit(100);
    res.status(200).json({
      success: true,
      data: { users: users.map((u) => u.toSafeJSON()) },
    });
  })
);

export default router;
