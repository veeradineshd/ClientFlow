import api from './api';

export const userService = {
  getUsers: async (params = {}) => {
    const { data } = await api.get('/users', { params });
    return data.data;
  },
  getUserById: async (id) => {
    const { data } = await api.get(`/users/${id}`);
    return data.data;
  },
  createUser: async (payload) => {
    const { data } = await api.post('/users', payload);
    return data.data;
  },
  updateUserStatus: async (id, isActive) => {
    const { data } = await api.patch(`/users/${id}/status`, { isActive });
    return data.data;
  },
  updateUserRole: async (id, role) => {
    const { data } = await api.patch(`/users/${id}/role`, { role });
    return data.data;
  },
};
