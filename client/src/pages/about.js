import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import '../styles/about.css'
import '../images/استادیوم.jpg'
import image7 from '../images/استادیوم.jpg'
import image1 from '../images/pngimg.com - coin_PNG36871.png'
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image100 from '../images/98.png'
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'
import SlamHeader from '../compoenents/SlamHeader';
import Sidebar from '../compoenents/Sidebar';

function About() {
  const [isLandscape, setIsLandscape] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      setIsLandscape(window.innerHeight <= 400);
    };
    
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  return (
    <div className="container1">
      <div className="con1">
        <Sidebar/>
        
        <div className="main1">
          <SlamHeader 
            teamName="سی تی"
            balance={1293000}
            cashCount={47}
            messagesCount={3}
          />

          <div className="card23" style={{
            background: 'linear-gradient(135deg, #0f766e 0%, #15803d 50%, #064e3b 100%)',
            borderRadius: isLandscape ? '12px' : 'clamp(16px, 4vw, 28px)',
            boxShadow: '0 16px 48px rgba(0, 0, 0, 0.25)',
            padding: isLandscape ? '12px 16px' : 'clamp(20px, 5vw, 56px) clamp(16px, 4vw, 48px)',
            margin: '0 auto',
            position: 'relative',
            overflow: 'auto',
            color: '#ffffff',
            fontFamily: '"Montserrat", sans-serif',
            width: '100%',
            maxWidth: '100%',
            boxSizing: 'border-box',
            maxHeight: isLandscape ? 'calc(100vh - 120px)' : 'none',
          }}>
            
            <style>
              {`
                @media (max-height: 400px) and (orientation: landscape) {
                  .card23 {
                    padding: 8px 16px !important;
                    border-radius: 8px !important;
                  }
                  
                  .about-title {
                    font-size: 1.5rem !important;
                    margin-bottom: 12px !important;
                    padding-bottom: 8px !important;
                  }
                  
                  .about-text {
                    font-size: 0.85rem !important;
                    line-height: 1.4 !important;
                    padding-right: 12px !important;
                  }
                  
                  .about-paragraph {
                    font-size: 0.85rem !important;
                    line-height: 1.4 !important;
                    margin-bottom: 8px !important;
                  }
                  
                  .features-grid {
                    gap: 8px !important;
                    margin-top: 16px !important;
                    grid-template-columns: repeat(4, 1fr) !important;
                  }
                  
                  .feature-item {
                    padding: 8px 12px !important;
                    flex-direction: row !important;
                    gap: 8px !important;
                  }
                  
                  .feature-icon {
                    font-size: 1.2rem !important;
                  }
                  
                  .feature-text {
                    font-size: 0.75rem !important;
                  }
                  
                  .soccer-ball {
                    width: 100px !important;
                    height: 100px !important;
                    top: -30px !important;
                    right: -30px !important;
                  }
                  
                  .goal-net {
                    width: 60px !important;
                    height: 60px !important;
                  }
                  
                  .text-container {
                    gap: 8px !important;
                    max-width: 95% !important;
                  }
                }
                
                @media (max-height: 350px) and (orientation: landscape) {
                  .card23 {
                    padding: 6px 12px !important;
                  }
                  
                  .about-title {
                    font-size: 1.3rem !important;
                    margin-bottom: 8px !important;
                  }
                  
                  .about-paragraph {
                    font-size: 0.75rem !important;
                    line-height: 1.3 !important;
                  }
                  
                  .feature-item {
                    padding: 6px 10px !important;
                  }
                  
                  .feature-icon {
                    font-size: 1rem !important;
                  }
                  
                  .feature-text {
                    font-size: 0.7rem !important;
                  }
                  
                  .features-grid {
                    gap: 6px !important;
                    margin-top: 12px !important;
                  }
                }
              `}
            </style>

            {/* Grass pattern background */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: `
                repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 2px, transparent 2px, transparent min(40px, 8vw)),
                repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 2px, transparent 2px, transparent min(40px, 8vw))
              `,
              pointerEvents: 'none',
              opacity: 0.8,
            }}></div>

            {/* Soccer ball element */}
            <div className="soccer-ball" style={{
              position: 'absolute',
              top: isLandscape ? '-30px' : '-50px',
              right: isLandscape ? '-30px' : '-50px',
              width: isLandscape ? 'min(100px, 20vw)' : 'min(200px, 30vw)',
              height: isLandscape ? 'min(100px, 20vw)' : 'min(200px, 30vw)',
              background: 'conic-gradient(#fff 0deg 36deg, #000 36deg 72deg, #fff 72deg 108deg, #000 108deg 144deg, #fff 144deg 180deg, #000 180deg 216deg, #fff 216deg 252deg, #000 252deg 288deg, #fff 288deg 324deg, #000 324deg 360deg)',
              borderRadius: '50%',
              opacity: isLandscape ? 0.15 : 0.25,
              transform: 'rotate(15deg)',
              boxShadow: '0 0 30px rgba(0,0,0,0.4)',
            }}></div>

            {/* Goal net pattern */}
            <div className="goal-net" style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: isLandscape ? 'min(60px, 12vw)' : 'min(100px, 15vw)',
              height: isLandscape ? 'min(60px, 12vw)' : 'min(100px, 15vw)',
              background: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.1) 10px, rgba(255,255,255,0.1) 12px)',
              opacity: 0.5,
            }}></div>

            <h2 className="about-title" style={{
              fontSize: isLandscape ? '1.5rem' : 'clamp(1.8rem, 6vw, 3rem)',
              fontWeight: '800',
              color: '#ffffff',
              marginBottom: isLandscape ? '12px' : 'clamp(24px, 6vw, 40px)',
              position: 'relative',
              paddingBottom: isLandscape ? '8px' : 'clamp(16px, 4vw, 24px)',
              lineHeight: isLandscape ? '1.3' : '1.2',
              textShadow: '4px 4px 8px rgba(0,0,0,0.5)',
              letterSpacing: '-1px',
              textTransform: 'uppercase',
              textAlign: 'center',
            }}>
              درباره ما
              <span style={{
                position: 'absolute',
                bottom: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: isLandscape ? 'min(80px, 20vw)' : 'min(120px, 25vw)',
                height: isLandscape ? 'min(4px, 1vw)' : 'min(8px, 1.5vw)',
                background: 'linear-gradient(90deg, transparent, #ffffff 50%, transparent)',
                borderRadius: '4px',
                boxShadow: '0 0 16px rgba(255,255,255,1)',
              }}></span>
            </h2>

            <div className="text-container" style={{
              display: 'grid',
              gap: isLandscape ? '8px' : 'clamp(20px, 5vw, 32px)',
              maxWidth: isLandscape ? 'min(95%, 1200px)' : 'min(85%, 1200px)',
              margin: '0 auto',
              fontSize: isLandscape ? '0.85rem' : 'clamp(0.9rem, 3vw, 1.125rem)',
              lineHeight: isLandscape ? '1.4' : '1.75',
              width: '100%',
            }}>
              {[
                'تیم ما متعهد است که با ارائه بهترین خدمات در زمینه مربیگری ورزشی و پرورش بازیکنان، بستری پویا و حرفه‌ای برای رشد استعدادها فراهم کند. هدف ما ارتقاء دانش و مهارت‌های فنی مربیان و بازیکنان جهت دستیابی به بالاترین سطح عملکرد ورزشی است.',
                'با بهره‌گیری از جدیدترین تکنولوژی‌ها، متدهای نوین آموزشی و تیمی فعال و با تجربه، سعی داریم تجربه‌ای منحصربه‌فرد و کارآمد را در اختیار کاربرانمان قرار دهیم. ارزش‌های ما شامل صداقت، تعهد، رشد مستمر و همکاری تیمی است که همواره راهنمای مسیر ما بوده‌اند.',
                'از همراهی شما قدردانی می‌کنیم و امیدواریم با ارائه بهترین خدمات محیطی دلپذیر و الهام‌بخش برای همه علاقه‌مندان به ورزش و پیشرفت فردی ایجاد کنیم.'
              ].map((text, index) => (
                <p key={index} className="about-paragraph" style={{
                  fontSize: isLandscape ? '0.85rem' : 'clamp(0.9rem, 3vw, 1.25rem)',
                  lineHeight: isLandscape ? '1.4' : 'clamp(1.6, 4vw, 2)',
                  textAlign: 'justify',
                  position: 'relative',
                  paddingRight: isLandscape ? '12px' : 'clamp(16px, 4vw, 28px)',
                  textShadow: '1px 1px 4px rgba(0,0,0,0.4)',
                  letterSpacing: '0.3px',
                  fontWeight: '500',
                  margin: 0,
                }}>
                  <span style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    width: isLandscape ? 'min(3px, 1vw)' : 'min(5px, 1.5vw)',
                    height: '100%',
                    background: 'linear-gradient(to bottom, #ffffff, #a1a1aa)',
                    borderRadius: '6px',
                    opacity: 0.8,
                  }}></span>
                  {text}
                </p>
              ))}
            </div>

            <div className="features-grid" style={{
              display: 'grid',
              gridTemplateColumns: isLandscape ? 'repeat(4, 1fr)' : 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
              gap: isLandscape ? '8px' : 'clamp(16px, 4vw, 28px)',
              marginTop: isLandscape ? '16px' : 'clamp(32px, 8vw, 56px)',
              width: '100%',
            }}>
              {[
                { icon: 'fas fa-medal', text: 'کیفیت برتر', color: '#fde047', bg: 'rgba(253, 224, 71, 0.25)', border: 'rgba(253, 224, 71, 0.4)' },
                { icon: 'fas fa-users', text: 'تیم حرفه‌ای', color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.25)', border: 'rgba(96, 165, 250, 0.4)' },
                { icon: 'fas fa-lightbulb', text: 'روش‌های نوین', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.25)', border: 'rgba(251, 191, 36, 0.4)' },
                { icon: 'fas fa-heart', text: 'علاقه به ورزش', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.25)', border: 'rgba(244, 63, 94, 0.4)' }
              ].map((item, index) => (
                <div key={index} className="feature-item" style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: item.bg,
                  padding: isLandscape ? '8px 12px' : 'clamp(16px, 4vw, 28px)',
                  borderRadius: isLandscape ? '12px' : 'clamp(16px, 4vw, 24px)',
                  transition: 'all 0.3s ease',
                  border: `2px solid ${item.border}`,
                  cursor: 'pointer',
                  flexDirection: isLandscape ? 'row' : (window.innerWidth < 480 ? 'row' : 'column'),
                  gap: isLandscape ? '8px' : 'clamp(12px, 3vw, 20px)',
                  textAlign: 'center',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.35)';
                  e.currentTarget.style.transform = 'scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 12px 36px rgba(0,0,0,0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = item.bg;
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}>
                  <i className={item.icon} className="feature-icon" style={{
                    fontSize: isLandscape ? '1.2rem' : 'clamp(1.5rem, 6vw, 2.5rem)',
                    color: item.color,
                    textShadow: '3px 3px 6px rgba(0,0,0,0.4)',
                  }}></i>
                  <span className="feature-text" style={{
                    fontSize: isLandscape ? '0.75rem' : 'clamp(0.9rem, 3.5vw, 1.375rem)',
                    fontWeight: '700',
                    color: '#ffffff',
                    textShadow: '2px 2px 4px rgba(0,0,0,0.4)',
                    textTransform: 'uppercase',
                  }}>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default About;