import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Attach JWT token from localStorage to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

// Global response interceptor — redirect to login on 401
api.interceptors.response.use(
  (response) => response,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Don't redirect if already on login/register/auth pages
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register') && !path.startsWith('/auth')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────
export const authAPI = {
  register:  (data) => api.post('/auth/register', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  resendOtp: (data) => api.post('/auth/resend-otp', data),
  login:     (data) => api.post('/auth/login', data),
  logout:    ()     => api.post('/auth/logout'),
  getMe:     ()     => api.get('/auth/me'),
  updateMe:  (data) => api.put('/auth/me', data),
};

// ─── Monitors ─────────────────────────────────────────
export const monitorsAPI = {
  getAll:       ()         => api.get('/monitors'),
  getOne:       (id)       => api.get(`/monitors/${id}`),
  create:       (data)     => api.post('/monitors', data),
  update:       (id, data) => api.put(`/monitors/${id}`, data),
  delete:       (id)       => api.delete(`/monitors/${id}`),
  getLogs:      (id, page=1) => api.get(`/monitors/${id}/logs?page=${page}&limit=50`),
  getStats:     (id)       => api.get(`/monitors/${id}/stats`),
  getPublic:    (id)       => api.get(`/monitors/${id}/public`),
};

// ─── Incidents ────────────────────────────────────────
export const incidentsAPI = {
  getAll:      (page=1, resolved) => {
    const params = new URLSearchParams({ page, limit: 20 });
    if (resolved !== undefined) params.set('resolved', resolved);
    return api.get(`/incidents?${params}`);
  },
  getByMonitor: (monitorId) => api.get(`/incidents/${monitorId}`),
};

export default api;
