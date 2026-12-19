import { Router } from 'express';
import { z } from 'zod';
import { Address } from '../../models/Address.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  line1: z.string().trim().min(3),
  line2: z.string().trim().optional(),
  landmark: z.string().trim().optional(),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  isDefault: z.boolean().default(false),
});

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const addresses = await Address.find({ userId: req.user._id }).sort({
      isDefault: -1,
      updatedAt: -1,
    });
    res.status(200).json({ success: true, data: { addresses } });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = addressSchema.parse(req.body);
    if (input.isDefault) {
      await Address.updateMany({ userId: req.user._id }, { isDefault: false });
    }
    const address = await Address.create({
      userId: req.user._id,
      label: input.label,
      line1: input.line1,
      line2: input.line2 || '',
      landmark: input.landmark || '',
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      location: { type: 'Point', coordinates: [input.longitude, input.latitude] },
      isDefault: input.isDefault,
    });
    res.status(201).json({ success: true, data: { address } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await Address.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      throw new AppError('Address not found', 404, 'ADDRESS_NOT_FOUND');
    }
    res.status(200).json({ success: true, data: { message: 'Address removed' } });
  })
);

export default router;
