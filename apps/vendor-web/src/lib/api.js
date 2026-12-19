import { createApiClient } from '@dukaango/api-client';
import { useVendorAuth } from '../store/useVendorAuth';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const api = createApiClient({
  baseUrl: API_BASE,
  getToken: () => useVendorAuth.getState().accessToken,
  getRefreshToken: () => useVendorAuth.getState().refreshToken,
  onTokensRefreshed: (data) => useVendorAuth.getState().setAuth(data),
  onAuthFailure: () => useVendorAuth.getState().clearAuth(),
});

export function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}
