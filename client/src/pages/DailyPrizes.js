import React, { useState } from 'react';
import Sidebar from '../compoenents/Sidebar';
import SlamHeader from '../compoenents/SlamHeader';
import '../styles/coatch.css';
import '../styles/player.css';

function DailyPrizes() {
  const [message, setMessage] = useState('');

  const rewards = [
    { type: 'coin', value: '500' },
    { type: 'cash', value: '1' },
    { type: 'coin', value: '1000' },
    { type: 'cash', value: '2' },
    { type: 'coin', value: '2000' },
    { type: 'cash', value: '3' },
    { type: 'coin', value: '4000' },
    { type: 'cash', value: '4' },
    { type: 'coin', value: '6000' },
    { type: 'cash', value: '5' },
  ];

  const handlePurchase = () => {
    setMessage('برای تکمیل خرید اشتراک طلایی، سرویس پرداخت باید به این دکمه متصل شود.');
  };

  return (
    <div className="container1">
      <div className="con1">
        <Sidebar />
        <div className="main1">
          <SlamHeader />

          {message && (
            <div
              role="status"
              style={{
                padding: '12px 16px',
                margin: '12px 20px',
                background: '#fff3cd',
                color: '#856404',
                borderRadius: 8,
                textAlign: 'center',
              }}
            >
              {message}
            </div>
          )}

          <div className="card313" dir="rtl">
            <section style={styles.panel} aria-labelledby="daily-rewards-title">
              <h2 id="daily-rewards-title" style={styles.dailyTitle}>
                جوایز روزانه
              </h2>

              <p style={styles.description}>
                هر روز به این صفحه سر بزن و جوایز رو دریافت کن. حواست باشه مربی اگر یه روز نیای باید از اول مسیر رو بری
              </p>

              <div style={styles.rewards}>
                {rewards.map((reward, index) => (
                  <div style={styles.reward} key={`${reward.type}-${reward.value}-${index}`}>
                    <span
                      aria-hidden="true"
                      style={reward.type === 'coin' ? styles.coinIcon : styles.cashIcon}
                    >
                      {reward.type === 'coin' ? '$' : '💵'}
                    </span>
                    <span style={styles.rewardValue}>{reward.value}</span>
                  </div>
                ))}
              </div>
            </section>

            <section style={styles.panel} aria-labelledby="gold-subscription-title">
              <h2 id="gold-subscription-title" style={styles.goldTitle}>
                اشتراک طلایی
              </h2>

              <p style={styles.description}>
                با خرید اشتراک طلایی می توانید به مدت 30 روز از قابلیت های ویژه استفاده کنید
              </p>

              <button type="button" onClick={handlePurchase} style={styles.buyButton}>
                خرید
              </button>

              <div style={styles.benefits}>
                <span>تولید دو برابر سکه</span>
                <span>+</span>
                <span>تمرین انفرادی بیشتر</span>
                <span>+</span>
                <span>10% تخفیف برای تمامی خرید ها از فروشگاه</span>
                <span>+</span>
                <span>1+ به تمامی قابلیت های هر بازیکن</span>
                <span>+</span>
                <span>کادر پروفایل طلایی</span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  panel: {
    position: 'relative',
    boxSizing: 'border-box',
    width: 'calc(100% - 32px)',
    margin: '12px auto',
    padding: '24px 18px 18px',
    minHeight: 205,
    background: 'linear-gradient(135deg, #205b28 0%, #0d4b1b 55%, #174f20 100%)',
    border: '3px solid #e9f2e5',
    borderRadius: 8,
    boxShadow: '0 2px 5px rgba(0,0,0,.35), inset 0 0 18px rgba(0,0,0,.16)',
    color: '#fff',
    textAlign: 'center',
    overflow: 'hidden',
  },
  dailyTitle: {
    margin: '0 0 12px',
    color: '#fff',
    fontSize: 'clamp(22px, 3vw, 30px)',
    fontWeight: 900,
  },
  goldTitle: {
    margin: '0 0 12px',
    color: '#ffc400',
    fontSize: 'clamp(23px, 3vw, 31px)',
    fontWeight: 900,
  },
  description: {
    margin: '8px auto 18px',
    color: '#f5f5f5',
    fontSize: 'clamp(14px, 1.6vw, 18px)',
    lineHeight: 1.8,
    fontWeight: 600,
  },
  rewards: {
    display: 'grid',
    gridTemplateColumns: 'repeat(10, minmax(45px, 1fr))',
    alignItems: 'center',
    justifyItems: 'center',
    gap: 8,
    maxWidth: 900,
    margin: '12px auto 0',
  },
  reward: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 0,
  },
  coinIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'clamp(42px, 5.5vw, 62px)',
    height: 'clamp(42px, 5.5vw, 62px)',
    borderRadius: '50%',
    border: '5px solid #f5b51b',
    background: 'radial-gradient(circle at 35% 30%, #ffdf58, #d88b00 75%)',
    boxShadow: 'inset 0 0 0 3px rgba(255,235,130,.55), 0 2px 4px rgba(0,0,0,.3)',
    color: '#fff0a6',
    fontSize: 'clamp(26px, 3vw, 38px)',
    fontWeight: 900,
    textShadow: '0 1px 2px #9b5d00',
  },
  cashIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'clamp(42px, 5.5vw, 62px)',
    height: 'clamp(42px, 5.5vw, 62px)',
    fontSize: 'clamp(34px, 4vw, 48px)',
    filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.3))',
  },
  rewardValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 700,
  },
  buyButton: {
    display: 'block',
    minWidth: 118,
    margin: '8px auto 16px',
    padding: '7px 30px',
    border: '1px solid #e6a900',
    borderRadius: 6,
    background: 'linear-gradient(#ffd42a, #ffb900)',
    color: '#111',
    fontSize: 23,
    fontWeight: 900,
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(0,0,0,.25)',
  },
  benefits: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px 12px',
    width: '100%',
    boxSizing: 'border-box',
    padding: '7px 10px',
    borderRadius: 5,
    background: 'rgba(0,0,0,.72)',
    color: '#fff',
    fontSize: 'clamp(11px, 1.35vw, 15px)',
    fontWeight: 600,
    lineHeight: 1.7,
  },
};

export default DailyPrizes;
