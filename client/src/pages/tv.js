import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import image1 from '../images/پخش.jpg'
import image3 from '../images/pngimg.com - coin_PNG36871.png'
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'
import api from '../services/api';
import { facilityService } from '../services/facilityService';
import Sidebar from '../compoenents/Sidebar';
import SlamHeader from '../compoenents/SlamHeader';
import "../styles/risponsive.css"

function Tv() {
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [message, setMessage] = useState('');
  const [facilities, setFacilities] = useState(null);
  const [userData, setUserData] = useState({
    coins: 0,
    teamName: 'تیم من',
    facilities: {}
  });

  useEffect(() => {
    loadData();
    // به‌روز‌رسانی خودکار هر ۳۰ ثانیه برای نمایش سکه‌های تولید شده
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const facilitiesRes = await facilityService.getFacilities();
      
      if (facilitiesRes.success) {
        setFacilities(facilitiesRes.facilities);
        setUserData(prev => ({
          ...prev,
          coins: facilitiesRes.coins || 0,
          facilities: facilitiesRes.facilities || {}
        }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setMessage('خطا در بارگذاری اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    const currentLevel = facilities?.tvRights?.level || 1;
    const upgradeCost = currentLevel * 100;
    
    if (userData.coins < upgradeCost) {
      setMessage(`❌ سکه کافی ندارید (نیاز: ${upgradeCost})`);
      return;
    }
    
    if (!window.confirm(`حق‌پخش را به سطح ${currentLevel + 1} ارتقا دهید?\nهزینه: ${upgradeCost} سکه`)) {
      return;
    }

    setUpgrading(true);
    setMessage('');
    try {
      const res = await api.post('/squad/upgrade-facility', { facilityType: 'tvRights' });
      if (res.data.success) {
        setUserData(prev => ({
          ...prev,
          coins: res.data.coins,
          facilities: {
            ...prev.facilities,
            tvRights: res.data.facility
          }
        }));
        setMessage(`✅ ${res.data.message}`);
        setTimeout(() => loadData(), 1000);
      } else {
        setMessage(`❌ ${res.data.message}`);
      }
    } catch (err) {
      setMessage(`❌ خطا: ${err.response?.data?.message || err.message}`);
    } finally {
      setUpgrading(false);
    }
  };

  const handleCollect = async () => {
    try {
      const res = await api.post('/squad/collect-coins', { facilityType: 'tvRights' });
      if (res.data.success) {
        setMessage(`✅ ${res.data.message}`);
        loadData();
      } else {
        setMessage(`❌ ${res.data.message}`);
      }
    } catch (err) {
      setMessage(`❌ خطا: ${err.response?.data?.message || err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="container1">
        <div className="con1">
          <div className="main1" style={{ padding: '2rem', textAlign: 'center' }}>
            <p>در حال بارگذاری...</p>
          </div>
        </div>
      </div>
    );
  }

  const tvRights = facilities?.tvRights || { level: 1, collectableCoins: 0, productionRate: 12, upgradeCost: 120, maxLevel: false };
  const currentLevel = tvRights.level || 1;
  const upgradeCost = currentLevel * 100;

  return (
    <div className="container1">
      <div className="con1">
        <Sidebar/>
        
        <div className="main1">
          <SlamHeader/>

          {message && (
            <div style={{ 
              padding: '1rem', 
              margin: '1rem', 
              backgroundColor: message.includes('❌') ? '#ffebee' : '#e8f5e9',
              color: message.includes('❌') ? '#c62828' : '#1b5e20',
              borderRadius: '4px',
              textAlign: 'center',
              border: message.includes('❌') ? '1px solid #ef5350' : '1px solid #4caf50'
            }}>
              {message}
            </div>
          )}

          <div className="card23">
            <div className="righttt">
              <div className="oodd">
                <h1>حق‌پخش تلویزیونی سطح {currentLevel}</h1>
                <p>حق‌پخش تلویزیونی می‌تواند درآمد تیم از طریق پخش‌های تلویزیونی را افزایش دهد.</p>
              </div>
              <div className="vasat">
                <div className="rast5">
                  <h3>ارتقا به سطح {currentLevel + 1}</h3>
                  <div className='kwnwedwj'>
                    <h5>هزینه ارتقا: {upgradeCost} </h5>
                    <img src={image3} alt="سکه"/>
                  </div>
                  <button
                    onClick={handleUpgrade}
                    disabled={upgrading || userData.coins < upgradeCost}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: (upgrading || userData.coins < upgradeCost) ? '#ccc' : '#0066cc',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: (upgrading || userData.coins < upgradeCost) ? 'not-allowed' : 'pointer',
                      marginTop: '1rem',
                      width: '100%'
                    }}
                  >
                    {upgrading ? 'در حال ارتقاء...' : userData.coins < upgradeCost ? 'سکه کافی نیست' : 'ارتقاء'}
                  </button>
                </div>
                <div className='ldlsd'>
                  <div className="dcsdcd">
                    <h3>سطح {currentLevel}</h3>
                    <p className='wla'>
                      درآمد از پخش‌ها: <span>+{currentLevel * 3000}</span> سکه/ماه
                    </p>
                    <p className='wla'>
                      شناخت برند: <span>+{currentLevel * 5}%</span>
                    </p>
                    {tvRights.collectableCoins > 0 && (
                      <button
                        onClick={handleCollect}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: '#007bff',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          marginTop: '1rem',
                          width: '100%'
                        }}
                      >
                        💰 برداشت {tvRights.collectableCoins} سکه
                      </button>
                    )}
                  </div>
                  <div className="dccdcdas">
                    <h3>سطح {currentLevel + 1}</h3>
                    <p className='wla'>
                      درآمد از پخش‌ها: <span>+{(currentLevel + 1) * 3000}</span> سکه/ماه
                    </p>
                    <p className='wla'>
                      شناخت برند: <span>+{(currentLevel + 1) * 5}%</span>
                    </p>
                  </div>
                </div>
              </div>
              <div className="paeen">
                <h6>حق‌پخش می‌تواند درآمد تیم را از طریق انتقال پخش و حق‌الپخش افزایش دهد.</h6>
              </div>
            </div>
            <div className="leftt">
              <div className="balach">
                <img src={image1} alt="حق‌پخش"/>
              </div>
              <div className="paeench">
                <h3>حق‌پخش</h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Tv;
