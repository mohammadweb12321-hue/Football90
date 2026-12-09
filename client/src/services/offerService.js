import api from './api';

export const offerService = {
  getActiveOffers: async () => {
    const response = await api.get('/offer/active');
    return response.data;
  },
  getOffer: async (id) => {
    const response = await api.get(`/offer/${id}`);
    return response.data;
  },
  getOffers: async () => {
    const response = await api.get('/offer');
    return response.data;
  },
  createOffer: async (data) => {
    const response = await api.post('/offer', data);
    return response.data;
  },
  deleteOffer: async (id) => {
    const response = await api.delete(`/offer/${id}`);
    return response.data;
  },
  createOfferPayment: async (offerId, userData = {}) => {
    const response = await api.post(`/offer/${offerId}/payment`, userData);
    return response.data;
  }
};
