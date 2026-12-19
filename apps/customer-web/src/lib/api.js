import { createApiClient } from '@dukaango/api-client';
import { useAuthStore } from '../store/useAuthStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const api = createApiClient({
  baseUrl: API_BASE,
  getToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: (data) => useAuthStore.getState().setAuth(data),
  onAuthFailure: () => useAuthStore.getState().clearAuth(),
});

export function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}
