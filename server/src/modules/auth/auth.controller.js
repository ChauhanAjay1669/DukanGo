import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from './auth.validation.js';
import * as authService from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  const data = await authService.registerUser(input);
  res.status(201).json({ success: true, data });
});

export const login = asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const data = await authService.loginUser(input);
  res.status(200).json({ success: true, data });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = refreshSchema.parse(req.body);
  const data = await authService.refreshAuthTokens(refreshToken);
  res.status(200).json({ success: true, data });
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = logoutSchema.parse(req.body || {});
  await authService.logoutUser(req.user._id, refreshToken);
  res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
});

export const requestOtp = asyncHandler(async (req, res) => {
  const { phone } = requestOtpSchema.parse(req.body);
  const data = await authService.requestPhoneOtp(phone);
  res.status(200).json({ success: true, data });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const input = verifyOtpSchema.parse(req.body);
  const data = await authService.verifyPhoneOtp(input);
  res.status(200).json({ success: true, data });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user.toSafeJSON() },
  });
});
