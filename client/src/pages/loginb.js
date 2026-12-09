import React, { useState } from 'react';
import '../styles//sdcdsdc.css'; // وارد کردن فایل CSS


const LoginBootstrap = () => {
  // حالت‌ها و توابع فرم (شبیه نمونه قبلی)
  // ...

  return (
    <div className="container vh-100 d-flex align-items-center justify-content-center" dir="rtl" style={{fontFamily: "'Vazirmatn', sans-serif"}}>
      <div className="card shadow" style={{maxWidth: '450px', width: '100%', borderRadius: '15px'}}>
        <div className="row g-0">
          {/* بخش عکس کنار فرم - نمایش در صفحه‌های بزرگ */}
          <div className="col-md-5 d-none d-md-block" style={{
            backgroundImage: "url('path_to_your_image.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderRadius: '15px 0 0 15px',
          }}>
          </div>

          {/* بخش فرم */}
          <div className="col-md-7 p-4">
            <h3 className="mb-4 text-center text-success fw-bold">ورود به حساب کاربری</h3>
            <form>
              <div className="mb-3">
                <label htmlFor="email" className="form-label fw-semibold">ایمیل</label>
                <input type="email" className="form-control" id="email" placeholder="ایمیل خود را وارد کنید" required />
              </div>
              <div className="mb-3">
                <label htmlFor="password" className="form-label fw-semibold">رمز عبور</label>
                <input type="password" className="form-control" id="password" placeholder="رمز عبور خود را وارد کنید" required />
              </div>
              <button type="submit" className="btn btn-success w-100 fw-bold">ورود</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginBootstrap;
