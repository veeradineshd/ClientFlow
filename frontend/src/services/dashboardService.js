import api from './api';

export const dashboardService = {
  getStats: async () => {
    const { data } = await api.get('/dashboard/stats');
    return data.data;
  },
  getRevenueAnalytics: async () => {
    const { data } = await api.get('/dashboard/revenue');
    return data.data;
  },
  getLeadAnalytics: async () => {
    const { data } = await api.get('/dashboard/leads');
    return data.data;
  },
  getCustomerAnalytics: async () => {
    const { data } = await api.get('/dashboard/customers');
    return data.data;
  },
};
