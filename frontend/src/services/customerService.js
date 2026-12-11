import api from './api';

export const customerService = {
  getCustomers: async (params = {}) => {
    const { data } = await api.get('/customers', { params });
    return data.data;
  },
  getCustomerById: async (id) => {
    const { data } = await api.get(`/customers/${id}`);
    return data.data;
  },
  createCustomer: async (payload) => {
    const { data } = await api.post('/customers', payload);
    return data.data;
  },
  updateCustomer: async (id, payload) => {
    const { data } = await api.put(`/customers/${id}`, payload);
    return data.data;
  },
  deleteCustomer: async (id) => {
    const { data } = await api.delete(`/customers/${id}`);
    return data.data;
  },
};
