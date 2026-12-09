import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import '../images/استادیوم.jpg'

function CoachProfile() {
  return (
    <div className="container1">
      <div className="con1">
        <div className="sidebar">
          <Link to="/">🏠 صفحه اصلی</Link>
          <Link to="/profile">👤 پروفایل مربی</Link>
          <Link to="/leagues">📊 لیگ‌های من</Link>
          <Link to="/training">📋 تمرین و تاکتیک</Link>
          <Link to="/camp">🏋️‍♂️ کمپ تمرینی</Link>
          <Link to="/players">🧍 بازیکنان</Link>
          <Link to="/coach">🎓 مربی</Link>
          <Link to="/shop">🛒 فروشگاه</Link>
          <Link to="/support">💬 پشتیبانی</Link>
        </div>
    
        <div className="main1">
    
          <div className="slam">
            <div className="left">
              <div className='col1'> <img src='../images/98.png' /> <span>نام تیم: سی تی</span></div>
              <div className='col2'> <img src='' /> <span>🪙 1,293,000</span></div>
              <div className='col3'> <img src='' /> <span>🎁 47 اسکناس</span> </div>
              <div className='col4'> <img src='' /> <span>📈 آمار</span></div>
              <div className='col5'>  <img src='' />  <span>📝 ثبت‌نام در کاپ حذف</span></div>
        
            
            </div>
            <div className="right">
              <div className="va">
                <h5>پیام‌ها</h5>
                <i></i>
              </div>
              <div className="va">
                <h5>تنظیمات کاربری</h5>
                <i></i>
              </div>
            </div>
          </div>
      <div className="carddd">
            <div className="nas">
              <div className="Ba">
                
                 <div className="bara">
                  <h3>سطح تیم سما دسته ۳ محلات (ورود)</h3>
                  <h3>()مربی قادر است به یک بازیکن در روز تمرین دهد</h3>
                  <h3>زمان باقی مانده شما برای مسابقه بعدی:14:21:38</h3>
                </div>
                <div className="bacha">
                  <h3>()حتما قبل از هر بازی حریف رو انالیز کن و از ترکیب و تاتب تیمت مطمی شو</h3>
                  <h3>هرچی سطح کمپ نوجوانان بالتر باشه بعد از بازنشستگی بازیکن بهتری میگیری</h3>
                  <h3>  جدی باش مربی چون تیم های درخشان لیگ ستارگان مبلغ ۱۰۰۰۰۰۰۰ت</h3>
                </div>
              </div>
              <div className="pa">
                <div className="pva">
                  <img src="../images/استادیوم.jpg" alt="استادیوم" />
                  <h5>استادیوم:سطح۱</h5>
                </div>
                <div className="pva">
                  <img src="../images/استادیوم.png" alt="استادیوم" />
                  <h5>اسپانسر:سطح۱</h5>
                </div>
                <div className="pva">
                  <img src="../images/استادیوم.png" alt="استادیوم" />
                  <h5>حق پخش تلوزیونی:سطح۱</h5>
                </div>
                <div className="pva">
                  <img src="../images/استادیوم.png" alt="استادیوم" />
                  <h5>کمپ پرورش نوجوانان:سطح۱</h5>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CoachProfile;