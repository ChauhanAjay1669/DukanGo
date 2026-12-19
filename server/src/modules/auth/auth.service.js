import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { User } from '../../models/User.js';
import { AppError } from '../../utils/AppError.js';
import { normalizeIndianPhone } from './auth.validation.js';

const MAX_ACTIVE_REFRESH_TOKENS = 5;
const MAX_OTP_ATTEMPTS = 5;
const OTP_TTL_MS = 10 * 60 * 1000;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateTokens(user) {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role, type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { sub: user._id.toString(), role: user.role, jti: crypto.randomUUID(), type: 'refresh' },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
}

export async function registerUser({ name, phone, email, password, role }) {
  const existingPhone = await User.findOne({ phone });
  if (existingPhone) {
    throw new AppError('An account with this phone number already exists', 409, 'PHONE_EXISTS');
  }

  if (email) {
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = new User({
    name,
    phone,
    ...(email ? { email: email.toLowerCase() } : {}),
    passwordHash,
    role,
  });

  const tokens = generateTokens(user);
  user.refreshTokenHashes = [hashToken(tokens.refreshToken)];
  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: user.toSafeJSON(),
    ...tokens,
  };
}

export async function loginUser({ identifier, password }) {
  const normalizedPhone = normalizeIndianPhone(identifier);
  const query = normalizedPhone
    ? { phone: normalizedPhone, isDeleted: false }
    : { email: identifier.toLowerCase(), isDeleted: false };

  const user = await User.findOne(query).select('+passwordHash +refreshTokenHashes');
  if (!user) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('User account is suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = generateTokens(user);
  const updatedHashes = [...(user.refreshTokenHashes || []), hashToken(tokens.refreshToken)];
  user.refreshTokenHashes = updatedHashes.slice(-MAX_ACTIVE_REFRESH_TOKENS);
  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: user.toSafeJSON(),
    ...tokens,
  };
}

export async function refreshAuthTokens(refreshToken) {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Refresh token expired', 401, 'REFRESH_TOKEN_EXPIRED');
    }
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  if (decoded.type !== 'refresh') {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHashes');
  if (!user || user.isDeleted) {
    throw new AppError('User account not found', 401, 'UNAUTHORIZED');
  }

  if (!user.isActive) {
    throw new AppError('User account is suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const incomingHash = hashToken(refreshToken);
  const existingHashes = user.refreshTokenHashes || [];
  if (!existingHashes.includes(incomingHash)) {
    throw new AppError('Refresh token has been revoked', 401, 'TOKEN_REVOKED');
  }

  const tokens = generateTokens(user);
  user.refreshTokenHashes = [
    ...existingHashes.filter((h) => h !== incomingHash),
    hashToken(tokens.refreshToken),
  ].slice(-MAX_ACTIVE_REFRESH_TOKENS);
  await user.save();

  return {
    user: user.toSafeJSON(),
    ...tokens,
  };
}

export async function logoutUser(userId, refreshToken) {
  const user = await User.findById(userId).select('+refreshTokenHashes');
  if (!user) {
    return;
  }

  if (refreshToken) {
    const targetHash = hashToken(refreshToken);
    user.refreshTokenHashes = (user.refreshTokenHashes || []).filter((h) => h !== targetHash);
  } else {
    user.refreshTokenHashes = [];
  }

  await user.save();
}

export async function requestPhoneOtp(phone) {
  const user = await User.findOne({ phone, isDeleted: false }).select(
    '+otpHash +otpExpiresAt +otpAttempts'
  );
  if (!user) {
    throw new AppError('User with this phone number was not found', 404, 'USER_NOT_FOUND');
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  user.otpHash = hashToken(otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.otpAttempts = 0;
  await user.save();

  return {
    phone: user.phone,
    expiresInSeconds: OTP_TTL_MS / 1000,
    ...(env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
  };
}

export async function verifyPhoneOtp({ phone, otp }) {
  const user = await User.findOne({ phone, isDeleted: false }).select(
    '+otpHash +otpExpiresAt +otpAttempts'
  );
  if (!user) {
    throw new AppError('User with this phone number was not found', 404, 'USER_NOT_FOUND');
  }

  if (!user.otpHash || !user.otpExpiresAt) {
    throw new AppError('No active OTP request found. Please request a new OTP.', 400, 'OTP_NOT_REQUESTED');
  }

  if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
    throw new AppError('Maximum OTP attempts exceeded. Please request a new OTP.', 429, 'OTP_MAX_ATTEMPTS');
  }

  if (user.otpExpiresAt.getTime() < Date.now()) {
    throw new AppError('OTP has expired. Please request a new OTP.', 400, 'OTP_EXPIRED');
  }

  if (hashToken(otp) !== user.otpHash) {
    user.otpAttempts += 1;
    await user.save();
    throw new AppError('Invalid OTP code', 400, 'INVALID_OTP');
  }

  user.isPhoneVerified = true;
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpAttempts = 0;
  await user.save();

  return {
    user: user.toSafeJSON(),
  };
}
