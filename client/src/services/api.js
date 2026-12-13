
import axios from 'axios';

// آدرس ثابت HTTPS بک‌اند Football90
const API_URL = 'https://api.nourraai.ir';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
});

// اضافه کردن توکن احراز هویت
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log('📤 API Request:', config.method?.toUpperCase(), config.url);
    return config;
  },
  (error) => Promise.reject(error)
);

// مدیریت پاسخ‌ها و خطاها
api.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error(
      '❌ API Error:',
      error.response?.status,
      error.config?.url,
      error.message
    );

    if (error.code === 'ECONNABORTED') {
      console.error('⏰ Timeout! سرور پاسخ نداد.');
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.hash = '#/login';
    }

    return Promise.reject(error);
  }
);

export default api;
