import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { socket } from '../socket';
import api from '../services/api';
import LogoImage from '../images/favicon.png';

import {
  FaEye,
  FaEyeSlash,
  FaEnvelope,
  FaLock,
  FaUser,
  FaFutbol
} from 'react-icons/fa';

import '../styles/register.css';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'user'
  });

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { setUser } = useUser();
  const { username, email, password, role } = formData;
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

    setMessage('');
    setMessageType('');
    setLoading(true);

    try {
      const res = await api.post('/auth/register', formData);

      if (res.data.success) {
        const { token, user: userData } = res.data;

        if (token) {
          localStorage.setItem('token', token);
        }

        if (userData) {
          localStorage.setItem('user', JSON.stringify(userData));
          setUser(userData);

          if (token) {
            socket.auth = { token };
            socket.connect();
          }
        }

        if (res.data.role) {
          localStorage.setItem('role', res.data.role);
        } else {
          localStorage.setItem('role', role);
        }

        setMessage(
          res.data.message ||
          res.data.msg ||
          'ثبت‌نام با موفقیت انجام شد!'
        );

        setMessageType('success');

        navigate('/TeamSetupWizard');

      } else {
        setMessage(
          res.data.message ||
          res.data.msg ||
          'خطا در ثبت‌نام'
        );

        setMessageType('error');
      }

    } catch (err) {
      console.error('Registration error:', err);

      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.msg ||
        (err.response
          ? 'خطا در ثبت‌نام'
          : 'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.');

      setMessage(errorMsg);
      setMessageType('error');

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page" dir="rtl">

      <div className="register-overlay"></div>

      <div className="register-box">

        {/* لوگو و عنوان */}

        <div className="register-header">

          <div className="register-logo-wrapper">
            <img
              src={LogoImage}
              alt="لوگوی سامانه"
              className="register-logo"
            />
          </div>

          <div className="register-brand">
            <FaFutbol />
            <span>مدیریت فوتبال</span>
          </div>

          <h1>به تیم ما بپیوندید!</h1>

          <p>
            حساب کاربری خود را بسازید و وارد دنیای فوتبال شوید.
          </p>

        </div>

        {/* فرم ثبت نام */}

        <form onSubmit={onSubmit} className="register-form">

          {/* نام کاربری */}

          <div className="register-field">

            <label htmlFor="register-username">
              نام کاربری
            </label>

            <div className="register-input-wrapper">

              <FaUser className="register-input-icon" />

              <input
                id="register-username"
                type="text"
                name="username"
                value={username}
                onChange={onChange}
                placeholder="نام خود را وارد کنید"
                autoComplete="username"
                required
                disabled={loading}
              />

            </div>

          </div>

          {/* ایمیل */}

          <div className="register-field">

            <label htmlFor="register-email">
              آدرس ایمیل
            </label>

            <div className="register-input-wrapper">

              <FaEnvelope className="register-input-icon" />

              <input
                id="register-email"
                type="email"
                name="email"
                value={email}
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

          <div className="register-field">

            <label htmlFor="register-password">
              رمز عبور
            </label>

            <div className="register-input-wrapper">

              <FaLock className="register-input-icon" />

              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={password}
                onChange={onChange}
                placeholder="رمز عبور خود را وارد کنید"
                autoComplete="new-password"
                required
                disabled={loading}
              />

              <button
                type="button"
                className="register-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? 'مخفی کردن رمز عبور'
                    : 'نمایش رمز عبور'
                }
                title={
                  showPassword
                    ? 'مخفی کردن رمز'
                    : 'نمایش رمز'
                }
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>

            </div>

          </div>

          {/* دکمه ثبت نام */}

          <button
            type="submit"
            className="register-submit-btn"
            disabled={loading}
          >

            {loading ? (
              <>
                <span className="register-spinner"></span>
                در حال ایجاد حساب کاربری...
              </>
            ) : (
              <>
                ایجاد حساب کاربری
                <span className="register-button-arrow">←</span>
              </>
            )}

          </button>

        </form>

        {/* پیام خطا و موفقیت */}

        {message && (
          <div
            className={`register-message ${messageType}`}
            role="alert"
            aria-live="polite"
          >

            <span className="register-message-icon">
              {messageType === 'success' ? '✓' : '⚠'}
            </span>

            <span>{message}</span>

          </div>
        )}

        {/* لینک ورود */}

        <div className="register-footer">

          <span>قبلاً حساب کاربری ساخته‌اید؟</span>

          <Link to="/login">
            وارد شوید
          </Link>

        </div>

        {/* متن پایین کارت */}

        <div className="register-bottom-text">
          <span className="register-bottom-line"></span>
          <span>شروع یک مسیر فوتبالی جدید</span>
          <span className="register-bottom-line"></span>
        </div>

      </div>

    </div>
  );
};

export default Register;