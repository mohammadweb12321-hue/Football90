import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useUser } from '../contexts/UserContext';
import { dailyRewardService } from '../services/dailyRewardService';
import { offerService } from '../services/offerService';

import { FaPhone, FaEnvelope, FaMapMarkerAlt, FaGift, FaTag } from "react-icons/fa";

import Image1 from '../images/0HsNN1LBSZwosPwDHz5lWANKIfgy7kFsuO9fOrh1/namad.png'
import Image2 from '../images/0HsNN1LBSZwosPwDHz5lWANKIfgy7kFsuO9fOrh1/ezgif-5aa45279c68915.png'
import Image3 from '../images/0HsNN1LBSZwosPwDHz5lWANKIfgy7kFsuO9fOrh1/logo.png';
import image4 from '../images/تیک-سبز.png'

import styles from '../styles/Home2.module.css';



function Home2() {
  const { user, setUser } = useUser();
  const navigate = useNavigate();

  const [backgroundImage, setBackgroundImage] = useState(`${process.env.PUBLIC_URL}/images/2398.jpg`);
    // جوایز روزانه
  const [showDailyRewards, setShowDailyRewards] = useState(false);
  const [rewardState, setRewardState] = useState(null);
  const [rewardLoading, setRewardLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);

  // آفرهای ویژه
  const [offers, setOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(false);

  useEffect(() => {
    const loadOffers = async () => {
      try {
        const res = await offerService.getActiveOffers();
        if (res && res.success) setOffers(res.offers || []);
      } catch (error) {
        console.error('Error loading offers:', error);
      }
    };
    loadOffers();
    // تازه‌سازی هر ۶۰ ثانیه (شمارش معکوس و آفرهای منقضی‌شده)
    const interval = setInterval(loadOffers, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleBuyOffer = (offer) => {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate(`/payment?offer=${offer._id}`);
  };

  const formatRemaining = (seconds) => {
    if (seconds == null || seconds <= 0) return 'منقضی شده';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h} ساعت و ${m} دقیقه مانده`;
    return `${m} دقیقه مانده`;
  };

  const openDailyRewards = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setShowDailyRewards(true);
    try {
      setRewardLoading(true);
      const res = await dailyRewardService.getState();
      if (res && res.success) {
        setRewardState(res);
      } else {
        alert(res?.message || 'خطا در دریافت جوایز روزانه');
        setShowDailyRewards(false);
      }
    } catch (error) {
      console.error('Error getting daily rewards:', error);
      alert('خطا در دریافت جوایز روزانه');
      setShowDailyRewards(false);
    } finally {
      setRewardLoading(false);
    }
  };

  const handleClaimDaily = async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      const res = await dailyRewardService.claim();
      if (res && res.success) {
        setRewardState(res);
        if (user && typeof res.banknotes === 'number') {
          setUser({ ...user, banknotes: res.banknotes });
        }
      } else {
        alert(res?.message || 'خطا در دریافت جایزه');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'خطا در دریافت جایزه');
    } finally {
      setClaiming(false);
    }
  };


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
               <div className="text-center text-white">
          <div className="d-flex justify-content-center gap-4 flex-wrap">
            {/* کارت جوایز روزانه */}
            <div
              onClick={openDailyRewards}
              style={{
                cursor: 'pointer',
                background: 'rgba(255,255,255,0.14)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: '16px',
                padding: '1.5rem 2.5rem',
                minWidth: '230px',
                transition: 'all 0.3s'
              }}
            >
              <FaGift style={{ fontSize: '2.5rem', color: '#ffd700' }} />
              <h4 style={{ marginTop: '0.5rem', marginBottom: 0 }}>جوایز روزانه</h4>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', opacity: 0.9 }}>
                هر روز ۱ بار، ۱۰ روز متوالی 🎁
              </p>
            </div>

            {/* کارت آفر ویژه */}
            <a
              href="#offers"
              style={{
                display: 'block',
                color: 'white',
                textDecoration: 'none',
                background: 'rgba(255,255,255,0.14)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: '16px',
                padding: '1.5rem 2.5rem',
                minWidth: '230px',
                transition: 'all 0.3s'
              }}
            >
              <FaTag style={{ fontSize: '2.5rem', color: '#ff9800' }} />
              <h4 style={{ marginTop: '0.5rem', marginBottom: 0 }}>آفر تخفیف ویژه</h4>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', opacity: 0.9 }}>
                {offers.length > 0 ? `${offers.length} آفر فعال` : 'خرید گروهی با تخفیف'}
              </p>
            </a>
          </div>
        </div>

      </main>

            {/* بخش آفرهای ویژه */}
      <section id="offers" className="py-4" style={{ backgroundColor: '#f8f9fa' }}>
        <div className="container" style={{ direction: 'rtl' }}>
          <h3 className="text-center mb-4">
            <FaTag style={{ color: '#ff9800' }} /> آفرهای تخفیف ویژه
          </h3>
          {offersLoading && offers.length === 0 ? (
            <p className="text-center" style={{ color: '#666' }}>در حال بارگذاری...</p>
          ) : offers.length === 0 ? (
            <p className="text-center" style={{ color: '#666' }}>
              فعلا آفر فعالی نداریم؛ دوباره سر بزنید! 🏷️
            </p>
          ) : (
            <div className="row g-4 justify-content-center">
              {offers.map((offer) => (
                <div key={offer._id} className="col-12 col-md-6 col-lg-4">
                  <div style={{
                    background: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                    overflow: 'hidden',
                    border: '2px solid #ff9800',
                    height: '100%'
                  }}>
                    <div style={{
                      background: 'linear-gradient(135deg, #ff9800, #f4511e)',
                      color: 'white',
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <strong>
                        <FaTag /> {offer.title}
                      </strong>
                      <span style={{ fontSize: '0.8rem' }}>
                        ⏰ {formatRemaining(offer.secondsLeft)}
                      </span>
                    </div>
                    <div style={{ padding: '1rem' }}>
                      {(offer.players || []).map((p) => (
                        <div key={p._id} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginBottom: '0.5rem'
                        }}>
                          {p.imageUrl && (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              style={{ width: '32px', height: '32px', objectFit: 'cover', borderRadius: '4px' }}
                            />
                          )}
                          <span>{p.name}</span>
                          <span style={{ color: '#666', fontSize: '0.85rem' }}>({p.position})</span>
                        </div>
                      ))}
                      {offer.description && (
                        <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.5rem', marginBottom: '0' }}>
                          {offer.description}
                        </p>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                        <div>
                          {offer.originalTotal > 0 && (
                            <span style={{ textDecoration: 'line-through', color: '#999', fontSize: '0.85rem', marginLeft: '0.5rem' }}>
                              {offer.originalTotal.toLocaleString()} تومان
                            </span>
                          )}
                          <strong style={{ color: '#d32f2f', fontSize: '1.1rem' }}>
                            {offer.price.toLocaleString()} تومان
                          </strong>
                        </div>
                      </div>
                      <button
                        className="btn btn-danger w-100 mt-3"
                        onClick={() => handleBuyOffer(offer)}
                      >
                        خرید با پرداخت آنلاین
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>


      <section className={`${styles.statsSection} bg-dark text-white py-5`}>
        <div className="container14">
          <h2 className="text-center mb-4">آمار بازدید و کاربران سایت</h2>
          <div className="row text-center g-4">
            <div className="col-6 col-md-3">
              <div className={styles.statCard}>
                <div className={styles.statNumber}>1250</div>
                <div className={styles.statLabel}>کاربران آنلاین</div>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className={styles.statCard}>
                <div className={styles.statNumber}>50,342</div>
                <div className={styles.statLabel}>بازدید کل</div>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className={styles.statCard}>
                <div className={styles.statNumber}>8,765</div>
                <div className={styles.statLabel}>کاربران ثبت‌نام‌شده</div>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className={styles.statCard}>
                <div className={styles.statNumber}>1,324</div>
                <div className={styles.statLabel}>بازدید امروز</div>
              </div>
            </div>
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

      {/* مودال جوایز روزانه */}
      {showDailyRewards && (
        <div
          onClick={() => setShowDailyRewards(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '1.5rem',
              maxWidth: '540px',
              width: '100%',
              direction: 'rtl'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0 }}>
                <FaGift style={{ color: '#ff9800' }} /> جوایز روزانه
              </h4>
              <button
                onClick={() => setShowDailyRewards(false)}
                style={{ border: 'none', background: 'transparent', fontSize: '1.5rem', cursor: 'pointer', color: '#666' }}
              >
                ×
              </button>
            </div>

            {rewardLoading ? (
              <p className="text-center" style={{ color: '#666' }}>در حال بارگذاری...</p>
            ) : rewardState ? (
              <>
                {rewardState.streakBroken && (
                  <div style={{ background: '#fff3cd', color: '#856404', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                    ⚠️ یک روز جا افتاد! زنجیره شما از روز اول دوباره شروع می‌شود.
                  </div>
                )}
                {!rewardState.canClaim && rewardState.alreadyToday && (
                  <div style={{ background: '#d1ecf1', color: '#0c5460', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                    ✅ امروز جایزه‌تان را گرفته‌اید.
                    {rewardState.cycleDone
                      ? ' چرخه ۱۰ روزه تمام شد؛ فردا چرخه جدید شروع می‌شود!'
                      : ' فردا جایزه روز بعدی در انتظار شماست!'}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem' }}>
                  {rewardState.days.map((d) => (
                    <div
                      key={d.day}
                      style={{
                        border: `2px solid ${
                          d.status === 'today' ? '#ff9800' : d.status === 'done' ? '#28a745' : '#e0e0e0'
                        }`,
                        borderRadius: '10px',
                        padding: '0.6rem 0.2rem',
                        textAlign: 'center',
                        background: d.status === 'done' ? '#e8f5e9' : d.status === 'today' ? '#fff8e1' : '#fafafa',
                        opacity: d.status === 'locked' ? 0.55 : 1
                      }}
                    >
                      <div style={{ fontSize: '0.75rem', color: '#666' }}>روز {d.day}</div>
                      <div style={{ fontSize: '1.3rem' }}>
                        {d.status === 'done' ? '✅' : d.status === 'today' ? '🎁' : '🔒'}
                      </div>
                      <div style={{ fontWeight: 'bold', fontSize: '0.8rem' }}>{d.banknotes} اسکناس</div>
                    </div>
                  ))}
                </div>

                {rewardState.canClaim && (
                  <button
                    className="btn btn-warning w-100 mt-3"
                    disabled={claiming}
                    onClick={handleClaimDaily}
                  >
                    {claiming
                      ? 'در حال دریافت...'
                      : `🎁 دریافت جایزه روز ${rewardState.nextDay} (${rewardState.nextDay} اسکناس)`}
                  </button>
                )}

                <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#666', textAlign: 'center' }}>
                  موجودی اسکناس شما: <strong>{rewardState.banknotes}</strong>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}


  </div>



  );
}

export default Home2;
