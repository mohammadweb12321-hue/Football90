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
  const [siteStats, setSiteStats] = useState({ totalVisits: null, todayVisits: null, registeredUsers: null, totalVisitorDays: null });

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        try { await api.post('/analytics/visit'); } catch (error) {
          console.warn('ثبت بازدید انجام نشد.');
        }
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

      <section className={`${styles.statsSection} bg-dark text-white py-5`}>
        <div className="container14">
          <h2 className="text-center mb-4">آمار بازدید و کاربران سایت</h2>
          <div className="row text-center g-4">
            <div className="col-6 col-md-3"><div className={styles.statCard}><div className={styles.statNumber}>{siteStats.totalVisits == null ? '—' : siteStats.totalVisits.toLocaleString('fa-IR')}</div><div className={styles.statLabel}>بازدیدکنندگان یکتای کل</div></div></div>
            <div className="col-6 col-md-3"><div className={styles.statCard}><div className={styles.statNumber}>{siteStats.totalVisitorDays == null ? '—' : siteStats.totalVisitorDays.toLocaleString('fa-IR')}</div><div className={styles.statLabel}>مجموع بازدیدهای یکتای روزانه</div></div></div>
            <div className="col-6 col-md-3"><div className={styles.statCard}><div className={styles.statNumber}>{siteStats.registeredUsers == null ? '—' : siteStats.registeredUsers.toLocaleString('fa-IR')}</div><div className={styles.statLabel}>کاربران ثبت‌نام‌شده</div></div></div>
            <div className="col-6 col-md-3"><div className={styles.statCard}><div className={styles.statNumber}>{siteStats.todayVisits == null ? '—' : siteStats.todayVisits.toLocaleString('fa-IR')}</div><div className={styles.statLabel}>بازدیدکنندگان امروز</div></div></div>
          </div>
        </div>
      </section>




  
  <div className= {`${styles.footer}`}>

  

      

      
      
      {/* آخرین اخبار سایت */}
      <div className={`${styles.sdf}`}>
        <h3 className="title">فوتبال ۹۰</h3>
        <h4>به روز ترین سایت مربیگری فوتبال در ایران</h4>
        <ul className='shsq'>
        <div className={`${styles.wrfcr}`}> <li>   تمرین بازیکنان   </li> <img src={image4}/> </div>
        <div className={`${styles.wrfcr}`}> <li>   تمرین بازیکنان   </li> <img src={image4}/> </div>
        <div className={`${styles.wrfcr}`}> <li>   تمرین بازیکنان   </li> <img src={image4}/> </div>
        <div className={`${styles.wrfcr}`}> <li>   تمرین بازیکنان   </li> <img src={image4}/> </div>
        <div className={`${styles.wrfcr}`}> <li>   تمرین بازیکنان   </li> <img src={image4}/> </div>
        </ul>
      </div>

      {/* آخرین اخبار سایت */}
      <div className={`${styles.sdf}`} >

        <h3 className="title">آخرین اخبار سایت</h3>
        <ul className="list space-y-2">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <li key={item} className="list-item flex justify-between">
              <span className="date">1404/10/19</span>
              <span className="news-title">{item} تیر خبر</span>
            </li>
          ))}
        </ul>
      </div>
      
      {/* لینک‌های مفید */}
      <div className={`${styles.sdf}`} >
        <h3 className="title">لینک های مفید</h3>
        <ul className="list space-y-2">
          {["تماس با ما", "درباره ما", "قوانین و مقررات", "DMCA", "دانلود اپلیکیشن", "وبلاگ"].map((item) => (
            <li key={item}>
              <a    href="#" className="link"     >{item}</a>
            </li>
          ))}
        </ul>
      </div>

      {/* اطلاعات تماس */}
      <div className={`${styles.sdf}`} >
    
        <div className={`${styles.aksa}`}>
          <img src={Image1} alt='ds'/>
          <img src={Image2} alt='ds'/>
          <img src={Image3} alt='ds'/>
        </div>
        <div className="contact-info space-y-5">
          <div className="contact-item flex items-center gap-2">
            <FaEnvelope className="icon" />
            <span>EMAIL: info@ir.doal99.ir</span>
          </div>
          <div className="contact-item flex items-center gap-2">
            <FaPhone className="icon" />
            <span>CALL: +999910510472</span>
          </div>
          <div className="contact-item flex items-start gap-2">
            <FaMapMarkerAlt className="icon mt-1" />
            <span>Address: ایران، تهران، میدان فلسطین، شماره 2؛ فاهیل بیلگی</span>
          </div>
        </div>
      </div>



    

  

    </div>
    

    <div className={`${styles.sdhf}`} style={{ textAlign: 'right', direction: 'rtl' }}>

<div>   <div style={{ marginTop: '10px' }}>
    تمام حقوق این سایت برای فوتبال ۹۰ محفوظ می‌باشد
  </div>

  <div style={{ marginTop: '10px', fontWeight: 'bold', fontSize: '14px' }}>
    طراحی شده توسط واحد طراحی و توسعه فوتبال ۹۰
  </div> </div>
  

  <div style={{ marginLeft: '10px' }}>فوتبال ۹۰ در شبکه‌های مجازی:
  <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" style={{ marginLeft: '10px',  }}>
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="white" viewBox="0 0 24 24">
        <path d="M7.75 2a5.76 5.76 0 0 0-5.75 5.75v8.5A5.76 5.76 0 0 0 7.75 22h8.5a5.76 5.76 0 0 0 5.75-5.75v-8.5A5.76 5.76 0 0 0 16.25 2h-8.5zM12 7.75a4.25 4.25 0 1 1 0 8.5 4.25 4.25 0 0 1 0-8.5zm4.5-.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
      </svg>
    </a>
    <a href="https://t.me" target="_blank" rel="noopener noreferrer" style={{  marginLeft: '10px' ,  }}>
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="white" viewBox="0 0 24 24">
        <path d="M12 0C5.372 0 0 5.372 0 12c0 6.627 5.372 12 12 12s12-5.373 12-12c0-6.628-5.372-12-12-12zm5.31 7.23l-2.97 14.03c-.222 1.07-1.44 1.4-2.03.74l-3.56-4.04-1.72 1.66c-.3.3-.57.57-1.14.57l.41-5.76 10.4-9.4c.45-.41-.1-.64-.7-.43z"/>
      </svg>
    </a>
  </div>
    

  
</div>




    </div>
  );
}

export default Home2;
