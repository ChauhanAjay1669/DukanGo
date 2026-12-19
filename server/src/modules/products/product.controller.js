import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
} from './product.validation.js';
import * as productService from './product.service.js';

export const listProducts = asyncHandler(async (req, res) => {
  const query = listProductsQuerySchema.parse(req.query);
  const data = await productService.listCentralProducts(query);
  res.status(200).json({ success: true, data });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await productService.getCentralProductById(req.params.id);
  res.status(200).json({ success: true, data: { product } });
});

export const createProduct = asyncHandler(async (req, res) => {
  const input = createProductSchema.parse(req.body);
  const result = await productService.createCentralProduct(req.user, input);
  res.status(result.created ? 201 : 200).json({ success: true, data: result });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const updates = updateProductSchema.parse(req.body);
  const product = await productService.updateCentralProduct(req.params.id, updates);
  res.status(200).json({ success: true, data: { product } });
});
