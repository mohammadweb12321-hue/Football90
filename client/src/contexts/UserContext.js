import { createContext, useContext, useState, useEffect } from 'react';
import { socket } from '../socket';
import api from '../services/api';

const UserContext = createContext(undefined);

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        localStorage.removeItem('user');
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const response = await api.get('/auth/profile');
        const freshUser = response.data?.user || response.data;
        if (!freshUser?._id) {
          throw new Error('پاسخ پروفایل از سرور معتبر نیست');
        }

        if (active) {
          setUser(freshUser);
          socket.auth = { token };
          if (!socket.connected) socket.connect();
        }
      } catch (error) {
        console.error('خطا در بازیابی نشست کاربر:', error);
        if (error.response?.status === 401 || error.response?.status === 404) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (active) setUser(null);
        } else {
          // در قطعی موقت شبکه، اطلاعات قبلی فقط برای نمایش موقت حفظ می‌شود.
          try {
            const cachedUser = JSON.parse(localStorage.getItem('user') || 'null');
            if (active) setUser(cachedUser);
          } catch {
            localStorage.removeItem('user');
            if (active) setUser(null);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else if (!localStorage.getItem('token')) {
      localStorage.removeItem('user');
    }
  }, [user]);

  const value = { user, setUser, loading };
  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser باید داخل UserProvider استفاده بشه');
  }
  return context;
}
