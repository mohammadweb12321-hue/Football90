import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { socket } from '../socket';
import LogoImage from '../images/favicon.png';
import api from '../services/api';

import { FaEye, FaEyeSlash, FaEnvelope, FaLock, FaFutbol } from 'react-icons/fa';

import '../styles/login.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { setUser } = useUser();
  const navigate = useNavigate();

  const onChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage('');
    setMessageType('');

    try {
      const res = await api.post('/auth/login', formData);

      if (!res.data.success) {
        throw new Error(
          res.data.message || res.data.msg || 'ورود ناموفق بود'
        );
      }

      const { token, user } = res.data;

      if (!token || !user) {
        throw new Error('اطلاعات دریافتی از سرور ناقص است');
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      setUser(user);

      socket.auth = { token };
      socket.connect();

      setMessage('ورود موفقیت‌آمیز بود! به زمین بازی خوش آمدید.');
      setMessageType('success');

      setTimeout(() => {
        navigate(user.role === 'admin' ? '/Addmin' : '/CoachProfile2');
      }, 1200);

    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.msg ||
        err.message ||
        'خطا در ورود به حساب کاربری';

      setMessage(errorMsg);
      setMessageType('error');

      console.error('Login error:', err);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" dir="rtl">

      <div className="auth-background-overlay"></div>

      <div className="auth-card">

        {/* لوگو و عنوان */}
        <div className="auth-header">

          <div className="auth-logo-wrapper">
            <img
              src={LogoImage}
              alt="لوگوی سامانه"
              className="auth-logo"
            />
          </div>

          <div className="auth-brand">
            <FaFutbol />
            <span>مدیریت فوتبال</span>
          </div>

          <h1>خوش برگشتید!</h1>

          <p>
            برای ورود به حساب کاربری خود اطلاعاتتان را وارد کنید.
          </p>

        </div>

        {/* فرم ورود */}
        <form className="auth-form" onSubmit={onSubmit}>

          {/* ایمیل */}
          <div className="auth-field">

            <label htmlFor="login-email">
              آدرس ایمیل
            </label>

            <div className="auth-input-wrapper">

              <FaEnvelope className="auth-input-icon" />

              <input
                id="login-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={onChange}
                placeholder="example@email.com"
                autoComplete="email"
                required
                disabled={loading}
                dir="ltr"
              />

            </div>

          </div>

          {/* رمز عبور */}
          <div className="auth-field">

            <div className="auth-label-row">
              <label htmlFor="login-password">
                رمز عبور
              </label>
            </div>

            <div className="auth-input-wrapper">

              <FaLock className="auth-input-icon" />

              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={onChange}
                placeholder="رمز عبور خود را وارد کنید"
                autoComplete="current-password"
                required
                disabled={loading}
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                title={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>

            </div>

          </div>

          {/* دکمه ورود */}
          <button
            type="submit"
            className="auth-submit-button"
            disabled={loading}
          >

            {loading ? (
              <>
                <span className="auth-spinner"></span>
                در حال ورود...
              </>
            ) : (
              <>
                ورود به حساب کاربری
                <span className="auth-button-arrow">←</span>
              </>
            )}

          </button>

        </form>

        {/* پیام سیستم */}
        {message && (
          <div
            className={`auth-message ${messageType}`}
            role="alert"
            aria-live="polite"
          >
            <span className="auth-message-icon">
              {messageType === 'success' ? '✓' : '⚠'}
            </span>

            <span>{message}</span>
          </div>
        )}

        {/* ثبت نام */}
        <div className="auth-footer">

          <span>هنوز حساب کاربری ندارید؟</span>

          <Link to="/register">
            ثبت‌نام کنید
          </Link>

        </div>

        {/* متن انتهایی */}
        <div className="auth-bottom-text">
          <span className="auth-bottom-line"></span>
          <span>همیشه در کنار تیم خود باشید</span>
          <span className="auth-bottom-line"></span>
        </div>

      </div>

    </div>
  );
};

export default Login;