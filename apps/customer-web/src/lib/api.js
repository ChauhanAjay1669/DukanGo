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
  const rupees = Number(paise || 0) / 100;
  const text = rupees % 1 === 0 ? String(Math.round(rupees)) : rupees.toFixed(2);
  const [whole, fraction] = text.split('.');
  // Indian digit grouping: 1,00,000
  const sign = whole.startsWith('-') ? '-' : '';
  const digits = sign ? whole.slice(1) : whole;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
  return `₹${sign}${grouped}${fraction ? `.${fraction}` : ''}`;
}

/**
 * Product images may be stored as:
 *  - relative paths served by the API: "/product-images/x.jpg", "/uploads/x.jpg"
 *  - absolute URLs pointing at a dev API host: "http://localhost:5000/..."
 *  - absolute CDN / external URLs: "https://cdn.example.com/x.jpg"
 * Relative and localhost URLs are resolved against the configured API origin
 * so images keep working when the API moves to a real domain; other absolute
 * URLs pass through untouched. Returns null when there is no usable image.
 */
export function resolveImageUrl(src) {
  if (!src || typeof src !== 'string') return null;
  const value = src.trim();
  if (!value) return null;
  if (value.startsWith('data:') || value.startsWith('blob:')) return value;

  let apiOrigin = '';
  try {
    apiOrigin = new URL(API_BASE).origin;
  } catch {
    apiOrigin = String(API_BASE).replace(/\/+$/, '');
  }

  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2'].includes(url.hostname)) {
        return `${apiOrigin}${url.pathname}${url.search}`;
      }
    } catch {
      return null;
    }
    return value;
  }

  const path = value.startsWith('/') ? value : `/${value}`;
  return `${apiOrigin}${path}`;
}
