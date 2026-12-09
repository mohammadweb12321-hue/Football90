// src/components/Sidebar.jsx
import React from 'react';
import { Link } from 'react-router-dom';

// آیکون‌ها (دقیقاً همان‌هایی که قبلاً داشتی)
import { 
  FaHome, 
  FaUser, 
  FaChartBar, 
  FaClipboardList, 
  FaDumbbell, 
  FaUsers, 
  FaChalkboardTeacher, 
  FaShoppingCart, 
  FaComments 
} from 'react-icons/fa';

// ایمپورت استایل‌ها – مسیر را با توجه به ساختار پروژه‌ات تنظیم کن
import '../styles/coatch.css';
import '../styles/onlineplay.css';

function Sidebar() {
  return (
    <div className="sidebar">
      <Link to="/">
        <FaHome /> صفحه اصلی
      </Link>
      
      <Link to="/profile">
        <FaUser /> پروفایل مربی
      </Link>
      
      <Link to="/liga">
        <FaChartBar /> لیگ‌های من
      </Link>
      
      <Link to="/tarkib">
        <FaClipboardList /> تمرین و تاکتیک
      </Link>
      
      <Link to="/tamrin">
        <FaDumbbell /> کمپ تمرینی
      </Link>
      
      <Link to="/player">
        <FaUsers /> بازیکنان
      </Link>
      
      <Link to="/morabi">
        <FaChalkboardTeacher /> مربی
      </Link>
      
      <Link to="/shop2">
        <FaShoppingCart /> فروشگاه
      </Link>
      
      <Link to="/poshtibani">
        <FaComments /> پشتیبانی
      </Link>

       <Link to="/amar">
        <FaComments />آمار
      </Link>

       <Link to="/hazfitable">
        <FaComments /> جام حذفی
      </Link>

      <Link to="/playerprofile">
        <FaComments /> اطلاعات تیم
      </Link>

      <Link to="/sponser">
        <FaComments /> اسپانسر
      </Link>

      <Link to="/tv">
        <FaComments /> تلوزیون
      </Link>

      <Link to="/stadium">
        <FaComments /> استادیوم
      </Link>

      <Link to="/weektable2">
        <FaComments /> بازی ها
      </Link>
      
      

    </div>
  );
}

export default Sidebar;