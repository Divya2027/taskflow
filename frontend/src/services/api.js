import axios from 'axios';
import { getTodayISO } from '../utils/date';

export function normalizeApiBaseUrl(rawUrl) {
  const configured = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!configured) {
    if (import.meta.env.PROD) {
      console.error('VITE_API_URL is not configured for production build.');
      return '/api';
    }
    return 'http://localhost:5000/api';
  }
  const clean = configured.replace(/\/+$/, '').replace(/(\/api)+$/i, '');
  return `${clean}/api`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

const TOKEN_KEY = 'taskflow_token';
const LEGACY_TOKEN_KEY = 'pineboard_token';

export function getStoredToken() {
  const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  if (token) return token;

  const legacyLocal = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacyLocal) {
    localStorage.setItem(TOKEN_KEY, legacyLocal);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    return legacyLocal;
  }

  const legacySession = sessionStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacySession) {
    sessionStorage.setItem(TOKEN_KEY, legacySession);
    sessionStorage.removeItem(LEGACY_TOKEN_KEY);
    return legacySession;
  }

  return null;
}

export function setStoredToken(token, rememberMe = true) {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  if (!token) return;
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  sessionStorage.removeItem(LEGACY_TOKEN_KEY);
}

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['X-Client-Date'] = getTodayISO();
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthAction =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
      if (!isAuthAction) {
        clearStoredToken();
        window.dispatchEvent(new CustomEvent('taskflow:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
