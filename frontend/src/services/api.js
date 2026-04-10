import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const res = await axios.post(`${API_URL}/auth/refresh?refreshToken=${refreshToken}`);
          const newToken = res.data.data.accessToken;
          localStorage.setItem('accessToken', newToken);
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

export const stationsAPI = {
  getAll: (page = 0, size = 10) => api.get(`/stations?page=${page}&size=${size}`),
  getById: (id) => api.get(`/stations/${id}`),
  getNearby: (lat, lng, radius = 10) =>
    api.get(`/stations/nearby?latitude=${lat}&longitude=${lng}&radius=${radius}`),
  filter: (params) => api.get('/stations/filter', { params }),
  create: (data) => api.post('/admin/stations', data),
  update: (id, data) => api.put(`/admin/stations/${id}`, data),
  delete: (id) => api.delete(`/admin/stations/${id}`),
};

export const bookingsAPI = {
  create: (data) => api.post('/bookings', data),
  cancel: (id, reason) =>
    api.delete(`/bookings/${id}?reason=${encodeURIComponent(reason || '')}`),
  getMyBookings: (page = 0, size = 10) =>
    api.get(`/bookings/my?page=${page}&size=${size}`),
  getByCode: (code) => api.get(`/bookings/code/${code}`),
  getStationBookings: (stationId, page = 0) =>
    api.get(`/bookings/station/${stationId}?page=${page}`),
  getAll: (page = 0, size = 20) =>
    api.get(`/admin/bookings?page=${page}&size=${size}`),
};

export const reviewsAPI = {
  create: (data) => api.post('/reviews', data),
  update: (id, data) => api.put(`/reviews/${id}`, data),
  delete: (id) => api.delete(`/reviews/${id}`),
  getStationReviews: (stationId, page = 0) =>
    api.get(`/reviews/station/${stationId}?page=${page}`),
  getMyReviews: (page = 0) => api.get(`/reviews/my?page=${page}`),
};

export const usersAPI = {
  getProfile: () => api.get('/users/me'),
};

export const adminAPI = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: (page = 0) => api.get(`/admin/users?page=${page}&size=20`),
};

export default api;
