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
  const rupees = Number(paise || 0) / 100;
  const text = rupees % 1 === 0 ? String(Math.round(rupees)) : rupees.toFixed(2);
  const [whole, fraction] = text.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `₹${fraction ? `${grouped}.${fraction}` : grouped}`;
}

/**
 * Product/shop images may be stored as absolute URLs, server-relative
 * paths (/uploads/...), or localhost URLs saved during development.
 * Normalise all of them against the configured API base so images
 * actually render in the browser. Returns null when there is no image.
 */
export function resolveImageUrl(value) {
  if (!value) return null;
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || typeof raw !== 'string') return null;
  const src = raw.trim();
  if (!src) return null;
  if (src.startsWith('data:') || src.startsWith('blob:')) return src;

  const base = API_BASE.replace(/\/+$/, '');
  // Relative path served by the API (e.g. /uploads/products/milk.png)
  if (src.startsWith('/')) return `${base}${src}`;
  if (!/^https?:\/\//i.test(src)) return `${base}/${src.replace(/^\.?\//, '')}`;

  try {
    const url = new URL(src);
    const isLocal = ['localhost', '127.0.0.1', '10.0.2.2', '0.0.0.0'].includes(url.hostname);
    if (isLocal) return `${base}${url.pathname}${url.search}`;
    return src;
  } catch {
    return src;
  }
}
