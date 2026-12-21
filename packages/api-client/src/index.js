export const API_V1_PREFIX = '/api/v1';

export function buildApiUrl(baseUrl, path) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${API_V1_PREFIX}${normalizedPath}`;
}

export function createApiClient({
  baseUrl = 'http://localhost:5000',
  getToken,
  getRefreshToken,
  onTokensRefreshed,
  onAuthFailure,
} = {}) {
  let refreshPromise = null;

  async function tryRefreshToken() {
    if (typeof getRefreshToken !== 'function') return null;
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;

    if (!refreshPromise) {
      refreshPromise = fetch(buildApiUrl(baseUrl, '/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
        .then(async (res) => {
          const json = await res.json().catch(() => ({}));
          if (!res.ok || !json?.data?.accessToken) {
            throw new Error('Session expired');
          }
          if (typeof onTokensRefreshed === 'function') {
            onTokensRefreshed(json.data);
          }
          return json.data.accessToken;
        })
        .catch(() => {
          if (typeof onAuthFailure === 'function') onAuthFailure();
          return null;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    return refreshPromise;
  }

  async function request(path, { method = 'GET', body, headers = {}, _retried = false } = {}) {
    const token = typeof getToken === 'function' ? getToken() : null;
    const res = await fetch(buildApiUrl(baseUrl, path), {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const json = await res.json().catch(() => ({}));

    if (res.status === 401 && !_retried && path !== '/auth/refresh' && path !== '/auth/login') {
      const newToken = await tryRefreshToken();
      if (newToken) {
        return request(path, {
          method,
          body,
          headers: { ...headers, Authorization: `Bearer ${newToken}` },
          _retried: true,
        });
      }
    }

    if (!res.ok) {
      const detailText = Array.isArray(json?.error?.details)
        ? json.error.details.map((d) => `${d.path ? `${d.path}: ` : ''}${d.message}`).join(' • ')
        : '';
      const baseMsg = json?.error?.message || `Request failed with ${res.status}`;
      const error = new Error(detailText ? `${baseMsg} — ${detailText}` : baseMsg);
      error.code = json?.error?.code || 'REQUEST_FAILED';
      error.status = res.status;
      error.details = json?.error?.details;
      throw error;
    }
    return json.data;
  }

  return {
    get: (path) => request(path, { method: 'GET' }),
    post: (path, body) => request(path, { method: 'POST', body }),
    patch: (path, body) => request(path, { method: 'PATCH', body }),
    del: (path) => request(path, { method: 'DELETE' }),
  };
}
