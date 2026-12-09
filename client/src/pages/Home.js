import React from 'react';
import { Link } from 'react-router-dom';
import styles from '../styles/Home.module.css';
import ballImage from '../assets/favicon.png'; // فرض بر این است که تصویر favicon.png در assets هست
import backgroundImage from '../assets/2398.jpg'; // فرض بر این است که تصویر 2398.jpg در assets هست

function Home() {
  return (
    <div className={styles.container}>
      <nav className={styles.nav}>
        <div className={styles.sal}>
          <Link to="/register" className={styles.log}>ثبت نام</Link>
          <Link to="/login" className={styles.sign}>ورود</Link>
        </div>

        <div className={styles.las}>
          <ul className={styles.uu}>
            <li>درباره ما</li>
            <li>دانلود نسخه اندروید</li>
            <li>تماس با ما</li>
          </ul>
        </div>
      </nav>

      <header 
        className={styles.fd} 
        style={{ backgroundImage: `url(${backgroundImage})` }}
      >
        {/* اگر می‌خواهید می‌توانید تصویر ballImage را اینجا نمایش دهید */}
        {/* <img src={ballImage} alt="Ball" /> */}
      </header>

      <main className={styles.fs}>
        {/* محتوای اصلی صفحه */}
      </main>
    </div>
  );
}

export default Home;
