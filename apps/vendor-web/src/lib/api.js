import { createApiClient } from '@dukaango/api-client';
import { useVendorAuth } from '../store/useVendorAuth';

export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const api = createApiClient({
  baseUrl: API_BASE,
  getToken: () => useVendorAuth.getState().accessToken,
  getRefreshToken: () => useVendorAuth.getState().refreshToken,
  onTokensRefreshed: (data) => useVendorAuth.getState().setAuth(data),
  onAuthFailure: () => useVendorAuth.getState().clearAuth(),
});

/**
 * Product images may be stored as relative paths (/uploads/..., /product-images/...)
 * or absolute URLs pointing at a dev host (localhost / 127.0.0.1). Always render
 * them against the configured API base so images show on every device/domain.
 */
export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const value = url.trim();
  if (!value) return '';
  if (value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (value.startsWith('/')) return `${API_BASE}${value}`;
  try {
    const parsed = new URL(value);
    if (['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2'].includes(parsed.hostname)) {
      return `${API_BASE}${parsed.pathname}${parsed.search}`;
    }
    return value;
  } catch {
    return `${API_BASE}/${value.replace(/^\/+/, '')}`;
  }
}

export function formatRupees(paise) {
  const rupees = Number(paise || 0) / 100;
  const text = Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
  const [whole, fraction] = text.split('.');
  const grouped = Number(whole).toLocaleString('en-IN');
  return `₹${fraction ? `${grouped}.${fraction}` : grouped}`;
}
