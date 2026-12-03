// Central API configuration. Set REACT_APP_API_URL per environment
// (e.g. in Vercel project settings) instead of hardcoding hosts in components.
export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

// Origin of the backend (without /api), for static assets like /uploads/...
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

// Turn a stored asset path into a usable URL. Absolute URLs and data URIs pass through.
export const assetUrl = (path, fallback = '') => {
    if (!path) return fallback;
    if (/^(https?:|data:|blob:)/i.test(path)) return path;
    return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};
