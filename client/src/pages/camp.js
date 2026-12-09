import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import '../styles/stadium.css'
import image1 from '../images/کمپ.jpg'
import image3 from '../images/pngimg.com - coin_PNG36871.png'
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'
import { facilityService } from '../services/facilityService';
import { userService } from '../services/userService';
import Sidebar from '../compoenents/Sidebar';
import SlamHeader from '../compoenents/SlamHeader';

function Stadium() {
  const [loading, setLoading] = useState(true);
  const [facilities, setFacilities] = useState(null);
  const [userData, setUserData] = useState({
    coins: 0,
    teamName: 'سی تی'
  });
  const [collecting, setCollecting] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [facilitiesRes, profileRes] = await Promise.all([
        facilityService.getFacilities(),
        userService.getProfile().catch(() => null)
      ]);

      if (facilitiesRes.success) {
        setFacilities(facilitiesRes.facilities);
        setUserData(prev => ({
          ...prev,
          coins: facilitiesRes.coins || 0
        }));
      }

      if (profileRes) {
        setUserData(prev => ({
          ...prev,
          teamName: profileRes.username || 'سی تی'
        }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setMessage('خطا در بارگذاری اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  const handleCollect = async (facilityType) => {
    try {
      setCollecting(true);
      setMessage('');
      const response = await facilityService.collectCoins(facilityType);
      if (response.success) {
        setMessage(`✅ ${response.collectedCoins} سکه برداشت شد!`);
        await loadData();
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'خطا در برداشت سکه');
    } finally {
      setCollecting(false);
    }
  };

  const handleUpgrade = async (facilityType) => {
    try {
      setUpgrading(true);
      setMessage('');
      const response = await facilityService.upgradeFacility(facilityType);
      if (response.success) {
        setMessage(`✅ ارتقاء ${facilityType} با موفقیت انجام شد!`);
        await loadData();
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'خطا در ارتقاء');
    } finally {
      setUpgrading(false);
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

  const youthCamp = facilities?.youthCamp || {
    level: 1,
    collectableCoins: 0,
    productionRate: 8,
    upgradeCost: 80,
    maxLevel: false
  };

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
              backgroundColor: message.includes('✅') ? '#d4edda' : '#f8d7da',
              color: message.includes('✅') ? '#155724' : '#721c24',
              borderRadius: '4px',
              textAlign: 'center'
            }}>
              {message}
            </div>
          )}

          <div className="card23">
            <div className="righttt">
              <div className="oodd">
                <h1>کمپ نوجوانان سطح {youthCamp.level}</h1>
                <p>کمپ نوجوانان شما در سطح {youthCamp.level} است. با ارتقاء آن می‌توانید بازیکنان بهتری جذب کنید.</p>
              </div>
              <div className="vasat">
                <div className="rast5">
                  <h3>ارتقا به سطح {youthCamp.level + 1}</h3>
                  <div className='kwnwedwj'>
                    <h5>هزینه ارتقا: {youthCamp.upgradeCost} </h5>
                    <img src={image3} alt="سکه"/>
                  </div>
                  <button
                    onClick={() => handleUpgrade('youthCamp')}
                    disabled={upgrading || youthCamp.maxLevel || userData.coins < youthCamp.upgradeCost}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: (upgrading || youthCamp.maxLevel || userData.coins < youthCamp.upgradeCost) ? '#ccc' : '#28a745',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: (upgrading || youthCamp.maxLevel || userData.coins < youthCamp.upgradeCost) ? 'not-allowed' : 'pointer',
                      marginTop: '1rem'
                    }}
                  >
                    {upgrading ? 'در حال ارتقاء...' : youthCamp.maxLevel ? 'حداکثر سطح' : 'ارتقاء'}
                  </button>
                </div>
                <div className='ldlsd'>
                  <div className="dcsdcd">
                    <h3>سطح {youthCamp.level}</h3>
                    <p className='wla'>
                      تولید سکه در ساعت: <span>+{youthCamp.productionRate}</span>
                    </p>
                    <p className='wla'>
                      Overall بازیکنان: <span>50-{50 + youthCamp.level * 2}</span>
                    </p>
                    {youthCamp.collectableCoins > 0 && (
                      <button
                        onClick={() => handleCollect('youthCamp')}
                        disabled={collecting}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: collecting ? '#ccc' : '#007bff',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: collecting ? 'not-allowed' : 'pointer',
                          marginTop: '1rem',
                          width: '100%'
                        }}
                      >
                        {collecting ? 'در حال برداشت...' : `برداشت ${youthCamp.collectableCoins} سکه`}
                      </button>
                    )}
                  </div>
                  {!youthCamp.maxLevel && (
                    <div className="dccdcdas">
                      <h3>سطح {youthCamp.level + 1}</h3>
                      <p className='wla'>
                        تولید سکه در ساعت: <span>+{youthCamp.productionRate + 8}</span>
                      </p>
                      <p className='wla'>
                        Overall بازیکنان: <span>50-{50 + (youthCamp.level + 1) * 2}</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <div className="paeen">
                <h6>هر ۱۰ ساعت مخزن کمپ پر می‌شود. قبل از آن سکه‌های ذخیره شده را برداشت کنید.</h6>
              </div>
            </div>
            <div className="leftt">
              <div className="balach">
                <img src={image1} alt="کمپ"/>
              </div>
              <div className="paeench">
                <h3>کمپ نوجوانان</h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Stadium;
