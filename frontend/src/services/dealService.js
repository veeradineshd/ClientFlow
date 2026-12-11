import api from './api';

export const dealService = {
  getDeals: async (params = {}) => {
    const { data } = await api.get('/deals', { params });
    return data.data;
  },
  getDealById: async (id) => {
    const { data } = await api.get(`/deals/${id}`);
    return data.data;
  },
  createDeal: async (payload) => {
    const { data } = await api.post('/deals', payload);
    return data.data;
  },
  updateDeal: async (id, payload) => {
    const { data } = await api.put(`/deals/${id}`, payload);
    return data.data;
  },
  updateDealStage: async (id, stage) => {
    const { data } = await api.patch(`/deals/${id}/stage`, { stage });
    return data.data;
  },
  deleteDeal: async (id) => {
    const { data } = await api.delete(`/deals/${id}`);
    return data.data;
  },
};
