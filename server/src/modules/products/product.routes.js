import { Router } from 'express';
import { USER_ROLES } from '@dukaango/shared-constants';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import * as productController from './product.controller.js';

const router = Router();

router.get('/', productController.listProducts);
router.get('/:id', productController.getProductById);
router.post(
  '/',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  productController.createProduct
);
router.patch(
  '/:id',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  productController.updateProduct
);

export default router;
