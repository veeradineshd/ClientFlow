import api from './api';

export const taskService = {
  getTasks: async (params = {}) => {
    const { data } = await api.get('/tasks', { params });
    return data.data;
  },
  getTaskById: async (id) => {
    const { data } = await api.get(`/tasks/${id}`);
    return data.data;
  },
  createTask: async (payload) => {
    const { data } = await api.post('/tasks', payload);
    return data.data;
  },
  updateTask: async (id, payload) => {
    const { data } = await api.put(`/tasks/${id}`, payload);
    return data.data;
  },
  updateTaskStatus: async (id, status) => {
    const { data } = await api.patch(`/tasks/${id}/status`, { status });
    return data.data;
  },
  deleteTask: async (id) => {
    const { data } = await api.delete(`/tasks/${id}`);
    return data.data;
  },
};
