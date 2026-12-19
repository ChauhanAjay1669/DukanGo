import { createApiClient } from '@dukaango/api-client';
import { useAdminAuth } from '../store/useAdminAuth';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const api = createApiClient({
  baseUrl: API_BASE,
  getToken: () => useAdminAuth.getState().accessToken,
  getRefreshToken: () => useAdminAuth.getState().refreshToken,
  onTokensRefreshed: (data) => useAdminAuth.getState().setAuth(data),
  onAuthFailure: () => useAdminAuth.getState().clearAuth(),
});

export function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}
