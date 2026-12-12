import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('furnova_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const lang = localStorage.getItem('furnova_lang') || 'en';
    config.headers['Accept-Language'] = lang;
    config.headers['X-Currency'] = localStorage.getItem('furnova_currency') || 'USD';
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && localStorage.getItem('furnova_token')) {
      const reqUrl = error.config?.url || '';
      if (!reqUrl.includes('/auth/login')) {
        localStorage.removeItem('furnova_token');
      }
    }
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server. Please check your connection.');
    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export default api;
