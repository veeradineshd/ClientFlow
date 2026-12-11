import api from './api';

export const reportService = {
  getSalesReport: async (params = {}) => {
    const { data } = await api.get('/reports/sales', { params });
    return data.data;
  },
  getLeadsReport: async (params = {}) => {
    const { data } = await api.get('/reports/leads', { params });
    return data.data;
  },
  getEmployeesReport: async (params = {}) => {
    const { data } = await api.get('/reports/employees', { params });
    return data.data;
  },
};
