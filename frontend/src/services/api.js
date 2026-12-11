import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    // Avoid triggering logout loop when checking /auth/me or submitting login/register
    const isAuthCheck =
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthCheck) {
      window.dispatchEvent(new CustomEvent('clientflow:unauthorized'));
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred';

    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export default api;
