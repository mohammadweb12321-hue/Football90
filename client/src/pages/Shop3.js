import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import '../images/استادیوم.jpg'
import '../styles/shop.css'
import image1 from '../کارت ها/کارت شجاع خلیل زاده.png'
import image2 from '../کارت ها/کارت-آرمین-سهرابیان.png'
import image3 from '../کارت ها/کارت-احسان-حاج-صفی.png'
import Image5 from '../کارت ها/کارت-داریوش-شجاعیان.png'
import image33 from  '../images/W1fs6vDMTXnivl431Y50atqMx2kyTCJc5kTmy6hF (1)/اریک-تن-هاخ.png'
import image34 from  '../images/W1fs6vDMTXnivl431Y50atqMx2kyTCJc5kTmy6hF (1)/حسین فرکی.png'
import image35 from  '../images/W1fs6vDMTXnivl431Y50atqMx2kyTCJc5kTmy6hF (1)/ماسیمیلیانو آلگری.png'
import image36 from  '../images/W1fs6vDMTXnivl431Y50atqMx2kyTCJc5kTmy6hF (1)/پرویز-مظلومی.png'

import image6 from '../images/cash.png'
import image7 from '../images/pngimg.com - coin_PNG36871.png'
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image100 from '../images/98.png'
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import image32 from '../images/pngimg.com - coin_PNG36871.png'
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'

function Shop() {
  const [activeTab, setActiveTab] = useState('player'); // 'player' یا 'coach'
  const [sortPrice, setSortPrice] = useState('');
  const [playerPosition, setPlayerPosition] = useState('');

  // داده‌های نمونه برای بازیکنان
  const playerCards = [
    { id: 1, image: image1, priceCash: 123, priceCoin: null, position: 'midfielder' },
    { id: 2, image: image2, priceCash: 100, priceCoin: null, position: 'forward' },
    { id: 3, image: image3, priceCash: null, priceCoin: 135, position: 'defender' },
    { id: 4, image: image3, priceCash: null, priceCoin: 150, position: 'goalkeeper' },
  ];

  // داده‌های نمونه برای مربیان
  const coachCards = [
    { id: 33, image: image33, priceCash: 200, priceCoin: null },
    { id: 34, image: image34, priceCash: null, priceCoin: 180 },
    { id: 35, image: image35, priceCash: 250, priceCoin: null },
    { id: 36, image: image36, priceCash: null, priceCoin: 220 },
  ];

  // فیلتر و مرتب‌سازی بازیکنان
  const filteredPlayers = playerCards.filter(player => {
    if (playerPosition && player.position !== playerPosition) {
      return false;
    }
    return true;
  }).sort((a, b) => {
    if (sortPrice === 'asc') {
      return (a.priceCash || a.priceCoin || 0) - (b.priceCash || b.priceCoin || 0);
    } else if (sortPrice === 'desc') {
      return (b.priceCash || b.priceCoin || 0) - (a.priceCash || a.priceCoin || 0);
    }
    return 0;
  });

  // مرتب‌سازی مربیان
  const sortedCoaches = [...coachCards].sort((a, b) => {
    if (sortPrice === 'asc') {
      return (a.priceCash || a.priceCoin || 0) - (b.priceCash || b.priceCoin || 0);
    } else if (sortPrice === 'desc') {
      return (b.priceCash || b.priceCoin || 0) - (a.priceCash || a.priceCoin || 0);
    }
    return 0;
  });

  // کارت‌های نمایشی بر اساس تب فعال
  const displayCards = activeTab === 'player' ? filteredPlayers : sortedCoaches;

  return (
    <div className="container1">
      <div className="con1">
        <div className="sidebar">
          <Link to="/"><FaHome /> صفحه اصلی</Link>
          <Link to="/profile"><FaUser /> پروفایل مربی</Link>
          <Link to="/leagues"><FaChartBar /> لیگ‌های من</Link>
          <Link to="/training"><FaClipboardList /> تمرین و تاکتیک</Link>
          <Link to="/camp"><FaDumbbell /> کمپ تمرینی</Link>
          <Link to="/players"><FaUsers /> بازیکنان</Link>
          <Link to="/coach"><FaChalkboardTeacher /> مربی</Link>
          <Link to="/shop"><FaShoppingCart /> فروشگاه</Link>
          <Link to="/support"><FaComments /> پشتیبانی</Link>
        </div>
        
        <div className="main1">
          <div className="slam">
            <div className="left">
              <div className='col1'> <img src={imagePcg} alt=''/> <span>نام تیم: سی تی</span></div>
              <div className='col2'> <img src={Image200} alt="سکه"/> <span> 1,293,000</span></div>
              <div className='col3'> <img src={cashImage} alt="پول" /> <span> 47 اسکناس</span> </div>
              <div className='col4'> <img src={Image300} alt="آمار"/> <span> آمار</span></div>
              <div className='col5'>  <img src={Image400} alt="ثبت‌نام"/>  <span> ثبت‌نام در کاپ حذف</span></div>
            </div>
                     
            <div className="right" style={{ direction: "rtl", textAlign: "center" }}>
              <div className="va" style={{ display: "inline-block", margin: "0  0px", position: "relative" }}>
                <div style={{ fontSize: 28, marginBottom: 6, color: "#777", position: "relative" }}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                  >
                    <path d="M20 2H4c-1.1 0-2 .9-2 2v16l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
                  </svg>
                  <span 
                    style={{
                      position: "absolute",
                      top: -6,
                      right: -6,
                      backgroundColor: "red",
                      color: "white",
                      borderRadius: "50%",
                      padding: "2px 6px",
                      fontSize: "0.6rem",
                      fontWeight: "bold",
                      minWidth: 16,
                      height: 16,
                      lineHeight: "16px",
                      textAlign: "center",
                      boxShadow: "0 0 2px rgba(0,0,0,0.5)"
                    }}
                  >
                    3
                  </span>
                </div>
                <h5 style={{ fontSize: "0.7rem", margin: 0, color: "#555" }}>پیام‌ها</h5>
              </div>
            
              <div className="va" style={{ display: "inline-block", margin: "0 10px" }}>
                <div style={{ fontSize: 28, marginBottom: 6, color: "#777" }}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                  >
                    <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 00.11-.64l-1.9-3.3a.5.5 0 00-.6-.22l-2.39.96a7.007 7.007 0 00-1.6-.94L14.5 4.15a.5.5 0 00-.5-.15l-3.04 1.44a7.007 7.007 0 00-1.6.94l-2.39-.96a.5.5 0 00-.6.22l-1.9 3.3a.5.5 0 00.11.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 00-.11.64l1.9 3.3a.5.5 0 00.6.22l2.39-.96c.48.36 1.01.67 1.6.94l.37 2.23c.05.24.24.41.5.41h3.04a.5.5 0 00.5-.41l.37-2.23a7.007 7.007 0 001.6-.94l2.39.96a.5.5 0 00.6-.22l1.9-3.3a.5.5 0 00-.11-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z" />
                  </svg>
                </div>
                <h5 style={{ fontSize: "0.7rem", margin: 0, color: "#555" }}>تنظیمات کاربری</h5>
              </div>
            </div>
          </div>
          
          <div className="card28">
            <div class="sas">
              <div class="sds">
                <div className='sscdee'> <img src={image6} alt='اسکناس'></img> <h2>خرید با اسکناس</h2></div>
                <div className='sscdee1'> <img src={image7} alt='سکه'></img> <h2>خرید با سکه </h2></div>
              </div>

              <div className="sdjdja">
                {/* دکمه‌های خرید بازیکن/مربی */}
                <div style={{ display: 'flex', width: 'fit-content', borderRadius: '8px', overflow: 'hidden' }}>
                  <a 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); setActiveTab('player'); }}
                    style={{
                      backgroundColor: activeTab === 'player' ? 'red' : 'gray',
                      color: 'white',
                      padding: '10px 20px',
                      textDecoration: 'none',
                      borderTopLeftRadius: '8px',
                      borderBottomLeftRadius: '8px',
                      display: 'inline-block',
                      fontWeight: 'bold',
                      textAlign: 'center',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                  >
                    خرید بازیکن
                  </a>

                  <a 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); setActiveTab('coach'); }}
                    style={{
                      backgroundColor: activeTab === 'coach' ? 'blue' : 'gray',
                      color: 'white',
                      padding: '10px 20px',
                      textDecoration: 'none',
                      borderTopRightRadius: '8px',
                      borderBottomRightRadius: '8px',
                      display: 'inline-block',
                      fontWeight: 'bold',
                      textAlign: 'center',
                      cursor: 'pointer',
                      userSelect: 'none',
                      marginLeft: '-1px',
                    }}
                  >
                    خرید مربی
                  </a>
                </div>

                {/* مرتب‌سازی بر اساس قیمت */}
                <div>
                  <label className='wes'>
                    مرتب‌سازی بر اساس قیمت:
                    <select 
                      name="sortPrice" 
                      style={{ marginLeft: "10px" }}
                      value={sortPrice}
                      onChange={(e) => setSortPrice(e.target.value)}
                    >
                      <option value="">انتخاب کنید</option>
                      <option value="asc">از کم به زیاد</option>
                      <option value="desc">از زیاد به کم</option>
                    </select>
                  </label>
                </div>

                {/* انتخاب پست بازیکن - فقط در حالت خرید بازیکن نمایش داده شود */}
                {activeTab === 'player' && (
                  <div>
                    <label className='wes'>
                      انتخاب پست بازیکن:
                      <select 
                        name="playerPosition" 
                        style={{ marginLeft: "10px" }}
                        value={playerPosition}
                        onChange={(e) => setPlayerPosition(e.target.value)}
                      >
                        <option value="">همه پست‌ها</option>
                        <option value="forward">مهاجم</option>
                        <option value="midfielder">هافبک</option>
                        <option value="defender">مدافع</option>
                        <option value="goalkeeper">دروازه‌بان</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>

              <div className="iwew">  
                <h6>توجه: بازیکنان و سرمربیانی که از فروشگاه خریداری می‌شوند و قراردادشان پایان فصل نیاز به تمدید دارد، یک سوم قیمت اصلی می‌باشد</h6>  
              </div>
            </div>

            <div className="pa2">
              {displayCards.map((card) => (
                <div key={card.id} className="pva">
                  <img src={card.image} alt="کارت" />
                  <h5>
                    {card.priceCash ? 
                      `خرید با اسکناس: ${card.priceCash}` : 
                      `خرید با سکه: ${card.priceCoin}`}
                  </h5>
                  {activeTab === 'player' && card.position && (
                    <p style={{ fontSize: '0.8rem', color: '#666', margin: '5px 0 0 0' }}>
                      پست: {
                        card.position === 'forward' ? 'مهاجم' :
                        card.position === 'midfielder' ? 'هافبک' :
                        card.position === 'defender' ? 'مدافع' :
                        card.position === 'goalkeeper' ? 'دروازه‌بان' : ''
                      }
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Shop;