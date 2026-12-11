import api from './api';

export const leadService = {
  getLeads: async (params = {}) => {
    const { data } = await api.get('/leads', { params });
    return data.data;
  },
  getLeadById: async (id) => {
    const { data } = await api.get(`/leads/${id}`);
    return data.data;
  },
  createLead: async (payload) => {
    const { data } = await api.post('/leads', payload);
    return data.data;
  },
  updateLead: async (id, payload) => {
    const { data } = await api.put(`/leads/${id}`, payload);
    return data.data;
  },
  updateLeadStatus: async (id, status) => {
    const { data } = await api.patch(`/leads/${id}/status`, { status });
    return data.data;
  },
  convertLead: async (id) => {
    const { data } = await api.post(`/leads/${id}/convert`);
    return data.data;
  },
  deleteLead: async (id) => {
    const { data } = await api.delete(`/leads/${id}`);
    return data.data;
  },
};
