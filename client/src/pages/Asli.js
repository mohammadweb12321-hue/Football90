import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import api from '../services/api';


import { FaPhone, FaEnvelope, FaMapMarkerAlt } from "react-icons/fa";

import Image1 from '../images/0HsNN1LBSZwosPwDHz5lWANKIfgy7kFsuO9fOrh1/namad.png'
import Image2 from '../images/0HsNN1LBSZwosPwDHz5lWANKIfgy7kFsuO9fOrh1/ezgif-5aa45279c68915.png'
import Image3 from '../images/0HsNN1LBSZwosPwDHz5lWANKIfgy7kFsuO9fOrh1/logo.png';
import image4 from '../images/تیک-سبز.png'

import styles from '../styles/Home2.module.css';



function Home2() {
  const { user } = useUser();
  const [backgroundImage, setBackgroundImage] = useState(`${process.env.PUBLIC_URL}/images/2398.jpg`);
  const [siteStats, setSiteStats] = useState({ totalVisits: null, todayVisits: null, registeredUsers: null });

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        await api.post('/analytics/visit');
        const response = await api.get('/analytics/public-stats');
        if (active && response.data?.success) setSiteStats(response.data.stats);
      } catch (error) {
        console.error('خطا در دریافت آمار واقعی سایت:', error);
      }
    };
    loadStats();
    return () => { active = false; };
  }, []);
  // تشخیص اینکه آیا کاربر تیمش را تنظیم کرده است
  const needsTeamSetup = user && (!user.teamName || user.teamName === 'سی تی' || user.teamName === '');

  useEffect(() => {
    const updateBackground = () => {
      if (window.innerWidth <= 768) {
        setBackgroundImage(`${process.env.PUBLIC_URL}/images/mob.jpg`);
        console.log('Mobile background loaded');
      } else {
        setBackgroundImage(`${process.env.PUBLIC_URL}/images/2398.jpg`);
        console.log('Desktop background loaded');
      }
    };

    updateBackground();
    window.addEventListener('resize', updateBackground);
    return () => window.removeEventListener('resize', updateBackground);
  }, []);

  return (
    <div className={`${styles.container} container-fluid p-0 d-flex flex-column min-vh-100`}>
      {/* بنر راه‌اندازی تیم - فقط برای کاربران بدون تیم */}
      {needsTeamSetup && (
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
          position: 'relative',
          zIndex: 1000
        }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '1.5rem' }}>🏗️ راه‌اندازی تیم</h3>
          <p style={{ margin: '0 0 15px 0', fontSize: '1rem' }}>
            هنوز تیم خود را تنظیم نکرده‌اید! برای شروع بازی، ابتدا تیم خود را راه‌اندازی کنید.
          </p>
          <Link 
            to="/TeamSetupWizard"
            style={{
              display: 'inline-block',
              padding: '12px 30px',
              background: '#fff',
              color: '#764ba2',
              borderRadius: '25px',
              textDecoration: 'none',
              fontWeight: 'bold',
              fontSize: '1.1rem',
              transition: 'all 0.3s',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            🚀 شروع راه‌اندازی تیم
          </Link>
        </div>
      )}

      <nav className={`navbar navbar-expand-lg ${styles.nav} py-2`}>
        <div className="container-fluid justify-content-between">
          
          <button
            className={`navbar-toggler hamburger-btn ${styles.hamburger}`}
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarResponsive"
            aria-controls="navbarResponsive"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
          </button>

          <div className={`collapse navbar-collapse justify-content-center order-lg-2 order-1`} id="navbarResponsive">
            <ul className={`navbar-nav d-flex flex-row gap-3 ${styles.uu}`}>
              <li className="nav-item"><span className="nav-link text-white">درباره ما</span></li>
              <li className="nav-item"><span className="nav-link text-white">دانلود نسخه اندروید</span></li>
              <li className="nav-item"><span className="nav-link text-white">تماس با ما</span></li>
            </ul>
          </div>
          <div className="    d-flex gap-2 order-lg-1 order-2">
            <Link to="/register" className={`btn btn-danger ${styles.log}`}>ثبت نام</Link>
            <Link to="/login" className={`btn btn-success ${styles.sign}`}>ورود</Link>
          </div>
        </div>
      </nav>

      <main
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          width: '100%',
          height: '800px',
        }}
        className="flex-grow-1 p-3 d-flex flex-column justify-content-center"
      >
        <div className="text-center text-white" dir="rtl">
          <h2 className="mb-3">به فوتبال ۹۰ خوش آمدید</h2>
          <p className="mb-4">برای مشاهده جوایز روزانه و پیشنهادهای تخفیف‌دار وارد مرکز جوایز شوید.</p>
          <Link to="/Rewards" className="btn btn-warning btn-lg">🎁 مشاهده جوایز و پیشنهادهای ویژه</Link>
        </div>
      </main>

      <section className={styles.statsSection} aria-labelledby="site-stats-title" dir="rtl">
        <div className={styles.statsInner}>
          <div className={styles.statsHeading}>
            <span className={styles.statsEyebrow}>فوتبال ۹۰</span>
            <h2 id="site-stats-title">آمار واقعی وب‌سایت</h2>
            <p>آمار بر اساس بازدیدکنندگان یکتای ثبت‌شده در سرور به‌روزرسانی می‌شود.</p>
          </div>
          <div className={styles.statsGrid}>
            <article className={styles.statCard}>
              <span className={styles.statLabel}>بازدیدکنندگان امروز</span>
              <strong className={styles.statNumber}>{siteStats.todayVisits == null ? '—' : siteStats.todayVisits.toLocaleString('fa-IR')}</strong>
            </article>
            <article className={styles.statCard}>
              <span className={styles.statLabel}>بازدیدکنندگان از ابتدای فعالیت</span>
              <strong className={styles.statNumber}>{siteStats.totalVisits == null ? '—' : siteStats.totalVisits.toLocaleString('fa-IR')}</strong>
            </article>
            <article className={styles.statCard}>
              <span className={styles.statLabel}>اعضای ثبت‌نام‌شده</span>
              <strong className={styles.statNumber}>{siteStats.registeredUsers == null ? '—' : siteStats.registeredUsers.toLocaleString('fa-IR')}</strong>
            </article>
          </div>
        </div>
      </section>




  
      <footer className={styles.footer} dir="rtl">
        <div className={styles.footerGrid}>
          <section className={styles.footerBrand}>
            <div className={styles.footerLogoRow}>
              <img src={Image3} alt="نشان فوتبال ۹۰" />
              <div><h2>فوتبال ۹۰</h2><p>مدیریت باشگاه، ساخت تیم و رقابت در دنیای فوتبال</p></div>
            </div>
            <p className={styles.footerDescription}>در فوتبال ۹۰ تیم خودت را بساز، بازیکنانت را پرورش بده، برای مسابقات آماده شو و جایگاهت را در جدول رقابت‌ها ارتقا بده.</p>
          </section>
          <nav className={styles.footerColumn} aria-label="دسترسی سریع">
            <h3>دسترسی سریع</h3>
            <Link to="/About">درباره فوتبال ۹۰</Link>
            <Link to="/register">ساخت حساب کاربری</Link>
            <Link to="/login">ورود به بازی</Link>
            <Link to="/Rewards">جوایز و پیشنهادها</Link>
          </nav>
          <section className={styles.footerColumn}>
            <h3>امکانات بازی</h3>
            <span>مدیریت تیم و ترکیب</span>
            <span>خرید و پرورش بازیکن</span>
            <span>تمرین و ارتقای بازیکنان</span>
            <span>شرکت در لیگ و جام حذفی</span>
          </section>
          <section className={styles.footerColumn}>
            <h3>ارتباط با ما</h3>
            <a href="mailto:info@football90.ir"><FaEnvelope aria-hidden="true" /> info@football90.ir</a>
            <p className={styles.footerNote}>برای پشتیبانی و پیگیری درخواست‌ها از بخش پشتیبانی داخل بازی استفاده کنید.</p>
            <Link to="/Poshtibani" className={styles.supportLink}>ورود به پشتیبانی</Link>
          </section>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear().toLocaleString('fa-IR')} فوتبال ۹۰ — تمامی حقوق محفوظ است.</span>
          <span>ساخته‌شده برای علاقه‌مندان به مدیریت و رقابت فوتبالی</span>
        </div>
      </footer>
    </div>
  );
}

export default Home2;
