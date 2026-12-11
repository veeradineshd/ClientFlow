import api from './api';

export const activityService = {
  getActivities: async (params = {}) => {
    const { data } = await api.get('/activities', { params });
    return data.data;
  },
  createActivity: async (payload) => {
    const { data } = await api.post('/activities', payload);
    return data.data;
  },
  deleteActivity: async (id) => {
    const { data } = await api.delete(`/activities/${id}`);
    return data.data;
  },
};
