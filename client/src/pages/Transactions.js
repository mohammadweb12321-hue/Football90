import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'
import { paymentService } from '../services/payment';
import { userService } from '../services/userService';

function Transactions() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [userData, setUserData] = useState({
    coins: 0,
    teamName: 'سی تی'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [transactionsRes, profileRes] = await Promise.all([
        paymentService.getTransactions(20),
        userService.getProfile().catch(() => null)
      ]);

      if (transactionsRes.success) {
        setTransactions(transactionsRes.transactions || []);
      }

      if (profileRes) {
        setUserData({
          coins: profileRes.coins || 0,
          teamName: profileRes.username || 'سی تی'
        });
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fa-IR');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
      case 'success':
        return '#28a745';
      case 'pending':
        return '#ffc107';
      case 'failed':
      case 'error':
        return '#dc3545';
      default:
        return '#6c757d';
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

  return (
    <div className="container1">
      <div className="con1">
        <div className="sidebar">
          <Link to="/"><FaHome /> صفحه اصلی</Link>
          <Link to="/Profile"><FaUser /> پروفایل مربی</Link>
          <Link to="/Liga"><FaChartBar /> لیگ‌های من</Link>
          <Link to="/Tamrin"><FaClipboardList /> تمرین و تاکتیک</Link>
          <Link to="/Camp"><FaDumbbell /> کمپ تمرینی</Link>
          <Link to="/Player"><FaUsers /> بازیکنان</Link>
          <Link to="/Morabi"><FaChalkboardTeacher /> مربی</Link>
          <Link to="/Shop"><FaShoppingCart /> فروشگاه</Link>
          <Link to="/Poshtibani"><FaComments /> پشتیبانی</Link>
        </div>
        <div className="main1">
          <div className="slam">
            <div className="left">
              <div className='col1'> <img src={imagePcg} alt=''/> <span>نام تیم: {userData.teamName}</span></div>
              <div className='col2'> <img src={Image200} alt="سکه"/> <span> {userData.coins.toLocaleString()}</span></div>
              <div className='col3'> <img src={cashImage} alt="پول" /> <span> 47 اسکناس</span> </div>
              <div className='col4'> <img src={Image300} alt="آمار"/> <span> آمار</span></div>
              <div className='col5'>  <img src={Image400} alt="ثبت‌نام"/>  <span> ثبت‌نام در کاپ حذف</span></div>
            </div>
            <div className="right" style={{ direction: "rtl", textAlign: "center" }}>
              {/* آیکون‌های پیام و تنظیمات */}
            </div>
          </div>

          <div style={{ padding: '2rem', direction: 'rtl' }}>
            <h2 style={{ marginBottom: '2rem' }}>تاریخچه تراکنش‌ها</h2>
            
            {transactions.length > 0 ? (
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '8px', 
                overflow: 'hidden',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>شناسه</th>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>نوع</th>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>مبلغ</th>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>وضعیت</th>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>تاریخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #dee2e6' }}>
                        <td style={{ padding: '1rem' }}>#{transaction.id || transaction._id}</td>
                        <td style={{ padding: '1rem' }}>{transaction.type || 'پرداخت'}</td>
                        <td style={{ padding: '1rem', fontWeight: 'bold' }}>
                          {transaction.amount?.toLocaleString() || 0} تومان
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            color: getStatusColor(transaction.status),
                            fontWeight: 'bold'
                          }}>
                            {transaction.status === 'completed' ? '✅ تکمیل شده' :
                             transaction.status === 'pending' ? '⏳ در انتظار' :
                             transaction.status === 'failed' ? '❌ ناموفق' : transaction.status}
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>{formatDate(transaction.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ 
                textAlign: 'center', 
                padding: '3rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px'
              }}>
                <p style={{ fontSize: '1.2rem', color: '#6c757d' }}>تراکنشی یافت نشد</p>
                <Link to="/Shop" style={{ 
                  display: 'inline-block',
                  marginTop: '1rem',
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#007bff',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '4px'
                }}>
                  رفتن به فروشگاه
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Transactions;
