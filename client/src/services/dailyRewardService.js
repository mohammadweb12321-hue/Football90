import api from './api';

export const dailyRewardService = {
  getState: async () => {
    const response = await api.get('/rewards/daily');
    return response.data;
  },
  claim: async () => {
    const response = await api.post('/rewards/daily/claim');
    return response.data;
  }
};
