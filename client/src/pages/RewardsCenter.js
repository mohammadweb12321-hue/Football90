import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { FaGift, FaTag } from 'react-icons/fa';
import Sidebar from '../compoenents/Sidebar';
import SlamHeader from '../compoenents/SlamHeader';
import { useUser } from '../contexts/UserContext';
import { dailyRewardService } from '../services/dailyRewardService';
import { offerService } from '../services/offerService';
import '../styles/coatch.css';
import '../styles/player.css';

const panelStyle = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: 14,
  padding: 'clamp(14px, 2vw, 24px)',
  boxShadow: '0 4px 16px rgba(0,0,0,.06)',
  minWidth: 0,
};

function RewardsCenter() {
  const { user, setUser } = useUser();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'offers' ? 'offers' : 'daily');
  const [rewardState, setRewardState] = useState(null);
  const [rewardLoading, setRewardLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [offers, setOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [offersError, setOffersError] = useState('');

  const loadDailyRewards = useCallback(async () => {
    if (!user) return;
    setRewardLoading(true);
    try {
      const res = await dailyRewardService.getState();
      if (res?.success) setRewardState(res);
      else setRewardState(null);
    } catch (error) {
      console.error('Error loading daily rewards:', error);
      setRewardState(null);
    } finally {
      setRewardLoading(false);
    }
  }, [user]);

  const loadOffers = useCallback(async () => {
    setOffersLoading(true);
    setOffersError('');
    try {
      const res = await offerService.getActiveOffers();
      if (res?.success) setOffers(res.offers || []);
      else setOffers([]);
    } catch (error) {
      console.error('Error loading active offers:', error);
      setOffersError('بارگذاری پیشنهادهای ویژه با خطا روبه‌رو شد. دوباره تلاش کنید.');
    } finally {
      setOffersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'daily' && user) loadDailyRewards();
  }, [activeTab, user, loadDailyRewards]);

  useEffect(() => {
    loadOffers();
    const interval = window.setInterval(loadOffers, 60000);
    return () => window.clearInterval(interval);
  }, [loadOffers]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'daily' ? { tab: 'daily' } : { tab: 'offers' }, { replace: true });
  };

  const handleClaimDaily = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (claiming) return;
    setClaiming(true);
    try {
      const res = await dailyRewardService.claim();
      if (res?.success) {
        setRewardState(res);
        if (typeof res.banknotes === 'number') {
          setUser((previous) => previous ? { ...previous, banknotes: res.banknotes } : previous);
        }
      } else {
        window.alert(res?.message || 'خطا در دریافت جایزه');
      }
    } catch (error) {
      window.alert(error.response?.data?.message || 'خطا در دریافت جایزه');
    } finally {
      setClaiming(false);
    }
  };

  const handleBuyOffer = (offer) => {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate(`/payment?offer=${encodeURIComponent(offer._id)}`);
  };

  const formatRemaining = (seconds) => {
    if (seconds == null || seconds <= 0) return 'منقضی شده';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours} ساعت و ${minutes} دقیقه مانده` : `${minutes} دقیقه مانده`;
  };

  return (
    <div className="container1">
      <div className="con1">
        <Sidebar />
        <div className="main1" style={{ minWidth: 0, width: '100%' }}>
          <SlamHeader />
          <main dir="rtl" style={{ padding: 'clamp(12px, 2vw, 24px)', minWidth: 0 }}>
            <header style={{ textAlign: 'center', marginBottom: 20 }}>
              <h1 style={{ fontSize: 'clamp(22px, 3vw, 32px)', fontWeight: 900, marginBottom: 8 }}>
                مرکز جوایز و پیشنهادهای ویژه
              </h1>
              <p style={{ color: '#64748b', margin: 0 }}>
                دریافت پاداش روزانه و مشاهده پیشنهادهای تخفیف‌دار در یک صفحه مستقل
              </p>
            </header>

            <div role="tablist" aria-label="بخش‌های مرکز جوایز" style={{
              display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 20
            }}>
              <button type="button" role="tab" aria-selected={activeTab === 'daily'}
                onClick={() => changeTab('daily')}
                style={{ border: 0, borderRadius: 10, padding: '12px 22px', cursor: 'pointer',
                  background: activeTab === 'daily' ? '#166534' : '#e5e7eb',
                  color: activeTab === 'daily' ? '#fff' : '#1f2937', fontWeight: 800 }}>
                <FaGift /> جوایز روزانه
              </button>
              <button type="button" role="tab" aria-selected={activeTab === 'offers'}
                onClick={() => changeTab('offers')}
                style={{ border: 0, borderRadius: 10, padding: '12px 22px', cursor: 'pointer',
                  background: activeTab === 'offers' ? '#c2410c' : '#e5e7eb',
                  color: activeTab === 'offers' ? '#fff' : '#1f2937', fontWeight: 800 }}>
                <FaTag /> پیشنهادهای ویژه
              </button>
            </div>

            {activeTab === 'daily' && (
              <section style={panelStyle} aria-labelledby="daily-rewards-heading">
                <h2 id="daily-rewards-heading" style={{ fontSize: 22, fontWeight: 900, marginBottom: 8 }}>
                  <FaGift style={{ color: '#d97706' }} /> جوایز روزانه
                </h2>
                <p style={{ color: '#64748b', lineHeight: 1.8 }}>
                  هر روز وارد بازی شو و جایزه همان روز را دریافت کن. اگر یک روز را از دست بدهی، زنجیره دریافت از ابتدا شروع می‌شود.
                </p>
                {!user ? (
                  <div style={{ textAlign: 'center', padding: 20 }}>
                    <p>برای مشاهده و دریافت جایزه روزانه ابتدا وارد حساب کاربری شو.</p>
                    <button className="btn btn-primary" onClick={() => navigate('/login')}>ورود به حساب</button>
                  </div>
                ) : rewardLoading ? (
                  <p role="status" style={{ textAlign: 'center', padding: 24 }}>در حال بارگذاری وضعیت جوایز...</p>
                ) : rewardState ? (
                  <>
                    {rewardState.streakBroken && (
                      <div role="status" style={{ background: '#fff3cd', color: '#856404', padding: 12, borderRadius: 8, marginBottom: 14 }}>
                        ⚠️ یک روز جا افتاد! زنجیره شما از روز اول دوباره شروع می‌شود.
                      </div>
                    )}
                    {!rewardState.canClaim && rewardState.alreadyToday && (
                      <div role="status" style={{ background: '#d1ecf1', color: '#0c5460', padding: 12, borderRadius: 8, marginBottom: 14 }}>
                        ✅ امروز جایزه‌تان را گرفته‌اید.
                        {rewardState.cycleDone ? ' چرخه ۱۰ روزه تمام شد؛ فردا چرخه جدید شروع می‌شود!' : ' فردا جایزه روز بعدی در انتظار شماست!'}
                      </div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(88px, 1fr))', gap: 10 }}>
                      {(rewardState.days || []).map((day) => (
                        <div key={day.day} style={{
                          border: `2px solid ${day.status === 'today' ? '#ff9800' : day.status === 'done' ? '#28a745' : '#e0e0e0'}`,
                          borderRadius: 10, padding: 12, textAlign: 'center',
                          background: day.status === 'done' ? '#e8f5e9' : day.status === 'today' ? '#fff8e1' : '#fafafa',
                          opacity: day.status === 'locked' ? 0.6 : 1,
                        }}>
                          <div style={{ fontSize: 12, color: '#64748b' }}>روز {day.day}</div>
                          <div style={{ fontSize: 24 }}>{day.status === 'done' ? '✅' : day.status === 'today' ? '🎁' : '🔒'}</div>
                          <strong>{day.banknotes} اسکناس</strong>
                        </div>
                      ))}
                    </div>
                    {rewardState.canClaim && (
                      <button className="btn btn-warning w-100 mt-3" disabled={claiming} onClick={handleClaimDaily}>
                        {claiming ? 'در حال دریافت...' : `🎁 دریافت جایزه روز ${rewardState.nextDay} (${rewardState.nextDay} اسکناس)`}
                      </button>
                    )}
                    <p style={{ textAlign: 'center', margin: '14px 0 0', color: '#475569' }}>
                      موجودی اسکناس شما: <strong>{rewardState.banknotes}</strong>
                    </p>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: 20 }}>
                    <p>وضعیت جوایز بارگذاری نشد.</p>
                    <button className="btn btn-outline-primary" onClick={loadDailyRewards}>تلاش مجدد</button>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'offers' && (
              <section aria-labelledby="special-offers-heading">
                <h2 id="special-offers-heading" style={{ fontSize: 22, fontWeight: 900, marginBottom: 16 }}>
                  <FaTag style={{ color: '#ea580c' }} /> پیشنهادهای تخفیف ویژه
                </h2>
                {offersLoading && offers.length === 0 ? (
                  <p role="status" style={{ textAlign: 'center', padding: 24 }}>در حال بارگذاری پیشنهادها...</p>
                ) : offersError && offers.length === 0 ? (
                  <div style={{ ...panelStyle, textAlign: 'center' }}>
                    <p>{offersError}</p>
                    <button className="btn btn-outline-primary" onClick={loadOffers}>تلاش مجدد</button>
                  </div>
                ) : offers.length === 0 ? (
                  <div style={{ ...panelStyle, textAlign: 'center', color: '#64748b' }}>
                    در حال حاضر پیشنهاد ویژه فعالی وجود ندارد.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16 }}>
                    {offers.map((offer) => (
                      <article key={offer._id} style={{ ...panelStyle, padding: 0, overflow: 'hidden' }}>
                        <div style={{ background: 'linear-gradient(135deg, #ff9800, #f4511e)', color: '#fff',
                          padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                          <strong><FaTag /> {offer.title}</strong>
                          <span style={{ fontSize: 13 }}>⏰ {formatRemaining(offer.secondsLeft)}</span>
                        </div>
                        <div style={{ padding: 16 }}>
                          {(offer.players || []).map((player) => (
                            <div key={player._id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                              {player.imageUrl && <img src={player.imageUrl} alt={player.name || 'بازیکن'} loading="lazy"
                                style={{ width: 38, height: 38, objectFit: 'cover', borderRadius: 6 }} />}
                              <span>{player.name}</span>
                              <span style={{ color: '#64748b', fontSize: 13 }}>({player.position})</span>
                            </div>
                          ))}
                          {offer.description && <p style={{ color: '#64748b', fontSize: 14 }}>{offer.description}</p>}
                          <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                            {offer.originalTotal > 0 && <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: 13 }}>
                              {Number(offer.originalTotal).toLocaleString('fa-IR')} تومان
                            </span>}
                            <strong style={{ color: '#b91c1c', fontSize: 19 }}>
                              {Number(offer.price || 0).toLocaleString('fa-IR')} تومان
                            </strong>
                          </div>
                          <button type="button" className="btn btn-danger w-100 mt-3" onClick={() => handleBuyOffer(offer)}>
                            خرید با پرداخت آنلاین
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default RewardsCenter;
