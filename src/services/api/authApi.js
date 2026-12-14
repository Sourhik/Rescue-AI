import { apiClient } from './apiClient';

export const authApi = {
  register(payload) {
    return apiClient.post('/api/auth/register', payload);
  },
  login(payload) {
    return apiClient.post('/api/auth/login', payload);
  },
  operatorLogin(payload) {
    return apiClient.post('/api/auth/operator-login', payload);
  },
  getMe() {
    return apiClient.get('/api/auth/me');
  },
};

export const aiApi = {
  analyzeText(text, hasLocation = true) {
    return apiClient.post('/api/ai/analyze-text', { text, hasLocation });
  },
  analyzeImage(file, hint = '') {
    const form = new FormData();
    form.append('image', file);
    if (hint) form.append('hint', hint);
    return apiClient.post('/api/ai/analyze-image', form, { timeout: 25000 });
  },
};

export const notificationsApi = {
  list(filters = {}) {
    const params = new URLSearchParams();
    if (filters.dept) params.append('dept', filters.dept);
    if (filters.userId) params.append('userId', filters.userId);
    const q = params.toString();
    return apiClient.get(`/api/notifications${q ? `?${q}` : ''}`);
  },
  markRead(id) {
    return apiClient.patch(`/api/notifications/${encodeURIComponent(id)}/read`, {});
  },
  markAllRead() {
    return apiClient.patch('/api/notifications/read-all', {});
  },
};

export const adminApi = {
  getOverview() {
    return apiClient.get('/api/admin/overview');
  },
  getUsers() {
    return apiClient.get('/api/admin/users');
  },
  toggleUser(id) {
    return apiClient.patch(`/api/admin/users/${encodeURIComponent(id)}/toggle`, {});
  },
  getOperators() {
    return apiClient.get('/api/admin/operators');
  },
  getIncidents() {
    return apiClient.get('/api/admin/incidents');
  },
};
