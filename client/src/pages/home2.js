import React from 'react';
import { Link } from 'react-router-dom';
import styles from '../styles/Home2.module.css';
import ballImage from '../assets/favicon.png';
import backgroundImage from '../assets/2398.jpg';

function Home2() {
  return (
    <div className={`${styles.container} container-fluid p-0 d-flex flex-column min-vh-100`}>
      <nav className={`navbar navbar-expand-lg ${styles.nav} py-2`}>
        <div className="container-fluid justify-content-between">
          {/* دکمه‌های راست */}
          <div className="d-flex gap-2 order-lg-1 order-2">
            <Link to="/register" className={`btn btn-danger ${styles.log}`}>ثبت نام</Link>
            <Link to="/login" className={`btn btn-success ${styles.sign}`}>ورود</Link>
          </div>
          
          {/* دکمه همبرگری استایل‌دهی شده */}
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

          {/* منوی وسط */}
          <div className={`collapse navbar-collapse justify-content-center order-lg-2 order-1`} id="navbarResponsive">
            <ul className={`navbar-nav d-flex flex-row gap-3 ${styles.uu}`}>
              <li className="nav-item"><span className="nav-link text-white">درباره ما</span></li>
              <li className="nav-item"><span className="nav-link text-white">دانلود نسخه اندروید</span></li>
              <li className="nav-item"><span className="nav-link text-white">تماس با ما</span></li>
            </ul>
          </div>
        </div>
      </nav>

      {/* بخش اصلی با پس‌زمینه */}
      <main 
        className={`${styles.fs} flex-grow-1 p-3 d-flex flex-column justify-content-center`} 
        style={{ 
          backgroundImage: `url(${backgroundImage})`, 
          backgroundRepeat: "no-repeat",
          backgroundSize: "cover", 
          backgroundPosition: "center center"
        }}
      >
        {/* محتوای اصلی صفحه */}
      </main>

     
    </div>
  );
}

export default Home2;
