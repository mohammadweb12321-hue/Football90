import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import '../images/استادیوم.jpg'
import '../styles/onlineplay.css'
import image1 from '../images/soccer-field-in-flat-style-football-stadium-illustration-on-isolated-background-sport-plan-sign-business-concept-vector.jpg'
import image2 from '../images/98.png'
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image100 from '../images/98.png'
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'
import Sidebar from '../compoenents/Sidebar';   // مسیر را درست کن


function WeekTable() {
  return (
    <div className="container1">
      <div className="con1">
        <Sidebar />
    
    
        <div className="main1">
    
         <div className="slam">
                            <div className="left">
                              <div className='col1'> <img src={imagePcg}  alt=''/> <span>نام تیم: سی تی</span></div>
                              <div className='col2'> <img src= {Image200} /> <span> 1,293,000</span></div>
                              <div className='col3'> <img src={cashImage} alt="پول" /> <span> 47 اسکناس</span> </div>
                              <div className='col4'> <img src= {Image300} /> <span> آمار</span></div>
                              <div className='col5'>  <img src= {Image400} />  <span> ثبت‌نام در کاپ حذف</span></div>
                        
                            
                            </div>
                 
                            <div className="right" style={{ direction: "rtl", textAlign: "center" }}>
                            <div className="va" style={{ display: "inline-block", margin: "0  0px", position: "relative" }}>
                            <div style={{ fontSize: 28, marginBottom: 6, color: "#777", position: "relative" }}>
                              {/* آیکون پیام */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 24 24"
                width="28"
                height="28"
              >
                <path d="M20 2H4c-1.1 0-2 .9-2 2v16l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
              </svg>
              {/* نوتیفیکیشن قرمز */}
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
              {/* آیکون تنظیمات */}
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


      <div className="cardd21">



        <div className='sfsrvsv'>
        <div className="ssk">
        <h3>بازی های لیگ هفته</h3>
        <h4>   میزبان       میهمان </h4>
        <h4>    بقبقب vs ساتق  </h4>


      


     </div>

     <hr />
     <div className="eiked">
        <h1>آمار بازی </h1>
        <div className='sadds1'>
          <img src={image2}/>
          <h5>کارت قرمز برای استقلال</h5>
        </div>
        <div className='sadds2'>
          <img src={image2}/>
          <h5>کارت قرمز برای پرسپوبیس</h5>
        </div>
        <div className='sadds3'>
          <img src={image2}/>
          <h5>گل برای استقلال</h5>
        </div>
        
     </div>
    
     <hr />
     <div className='sasdfdfewqq'> 
    
       <p>ورزشگاه آششیانه عقاب</p> </div>


    
        </div>
  

       
        <div className="dsddssew">
            <img src={image1} alt=""/>
        </div>
    
      </div>
          </div>
        </div>
      </div>
  
  );
}

export default WeekTable;