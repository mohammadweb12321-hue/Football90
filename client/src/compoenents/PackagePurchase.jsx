import React, { useState } from 'react';
import { useUser } from '../contexts/UserContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { FaCheck, FaTimes } from 'react-icons/fa';
import coinImage from '../images/getcoin.png';
import cashImage from '../images/cash.png';
import '../styles/PackagePurchase.css';

const packages = {
  coins: [
    { name: 'برنزی', amount: 1000000, price: 100000, color: '#cd7f32' },
    { name: 'نقره‌ای', amount: 3000000, price: 250000, color: '#c0c0c0' },
    { name: 'طلایی', amount: 9000000, price: 690000, color: '#ffd700' },
    { name: 'VIP', amount: 27000000, price: 1900000, color: '#b8860b' },
  ],
  banknotes: [
    { name: 'برنزی', amount: 100, price: 120000, color: '#cd7f32' },
    { name: 'نقره‌ای', amount: 300, price: 290000, color: '#c0c0c0' },
    { name: 'طلایی', amount: 900, price: 790000, color: '#ffd700' },
    { name: 'VIP', amount: 2700, price: 2100000, color: '#b8860b' },
  ],
};

const PackagePurchase = () => {
  const { user } = useUser();
  const [selectedType, setSelectedType] = useState('coins');
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [requestSent, setRequestSent] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const currentImage = selectedType === 'coins' ? coinImage : cashImage;

  if (!user) {
    return (
      <div className="pp-wrapper">
        <div className="pp-auth-box">
          <img src={coinImage} alt="سکه" className="pp-auth-icon" />
          <h2>لطفاً ابتدا وارد حساب کاربری شوید</h2>
          <p>برای خرید بسته‌ها نیاز به ورود دارید</p>
          <button onClick={() => (window.location.href = '/login')} className="pp-auth-btn">ورود / ثبت‌نام</button>
        </div>
      </div>
    );
  }

  const handleSelectPackage = (pkg) => { setSelectedPackage(pkg); setMessage(''); };

  const handleSubmitRequest = async () => {
    if (!selectedPackage) return;
    setLoading(true); setMessage('');
    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'https://api.nourraai.ir';
      const res = await axios.post(`${apiUrl}/api/purchase/request`, {
        packageType: selectedType, packageName: selectedPackage.name,
        amount: selectedPackage.amount, price: selectedPackage.price,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      if (res.data.success) { setRequestSent(true); setMessage('درخواست شما با موفقیت ثبت شد.'); }
      else { setMessage(res.data.message || 'خطا در ثبت درخواست'); }
    } catch (err) { setMessage(err.response?.data?.message || 'خطا در ارتباط با سرور'); }
    finally { setLoading(false); }
  };

  if (requestSent) {
    return (
      <div className="pp-wrapper">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="pp-success">
          <div className="pp-success-icon"><FaCheck size={50} style={{ color: 'white' }} /></div>
          <h2>درخواست با موفقیت ثبت شد!</h2>
          <p>{message}</p>
          <button onClick={() => { setRequestSent(false); setSelectedPackage(null); }} className="pp-success-btn">بازگشت</button>
        </motion.div>
      </div>
    );
  }

  if (selectedPackage) {
    return (
      <div className="pp-wrapper">
        <div className="pp-overlay" style={{ position: 'relative', margin: '40px auto', maxWidth: '480px' }}>
          <div className="pp-dialog">
            <button onClick={() => setSelectedPackage(null)} className="pp-dialog-close"><FaTimes /></button>
            <h2 className="pp-dialog-title" style={{ color: selectedPackage.color }}>
              <img src={currentImage} alt="" className="pp-dialog-icon" />
              خرید بسته {selectedPackage.name}
            </h2>
            <div className="pp-dialog-summary">
              <p className="amount" style={{ color: selectedPackage.color }}>
                <img src={currentImage} alt="" style={{ width: 35, height: 35 }} />
                {selectedPackage.amount.toLocaleString('fa-IR')} {selectedType === 'coins' ? 'سکه' : 'اسکناس'}
              </p>
              <p className="price" style={{ color: selectedPackage.color }}>{selectedPackage.price.toLocaleString('fa-IR')} تومان</p>
            </div>
            <div className="pp-dialog-payment">
              <h4>💳 مراحل پرداخت</h4>
              <p>لطفاً مبلغ دقیق را کارت به کارت کنید:</p>
              <div className="pp-card-num">6037-9918-9999-9999</div>
              <p style={{ marginTop: 10 }}>پس از پرداخت، اسکرین‌شات را به پشتیبانی ارسال کنید.</p>
            </div>
            <div className="pp-dialog-actions">
              <button onClick={handleSubmitRequest} disabled={loading} className="pp-confirm-btn">
                {loading ? '⏳ در حال ارسال...' : '✅ ارسال درخواست'}
              </button>
              <button onClick={() => setSelectedPackage(null)} className="pp-back-btn-dialog">بازگشت</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pp-wrapper">
      <div className="pp-header">
        <div className="pp-header-top">
          <img src={selectedType === 'coins' ? coinImage : cashImage} alt="" className="pp-header-icon" />
          <h1>خرید بسته‌های {selectedType === 'coins' ? 'سکه' : 'اسکناس'}</h1>
        </div>
        <p className="pp-header-sub">بسته مناسب خود را انتخاب کنید</p>
      </div>
      <div className="pp-tabs">
        <button onClick={() => setSelectedType('coins')} className={selectedType === 'coins' ? 'pp-tab coins-active' : 'pp-tab'}>
          <img src={coinImage} alt="" style={{ width: 22, height: 22 }} /> بسته سکه
        </button>
        <button onClick={() => setSelectedType('banknotes')} className={selectedType === 'banknotes' ? 'pp-tab banknotes-active' : 'pp-tab'}>
          <img src={cashImage} alt="" style={{ width: 22, height: 22 }} /> بسته اسکناس
        </button>
      </div>
      <div className="pp-grid">
        {packages[selectedType].map((pkg, index) => (
          <motion.div key={index} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.1 }} whileHover={{ y: -8 }}
            className="pp-card" onClick={() => handleSelectPackage(pkg)}>
            <div className="pp-card-top" style={{ background: `linear-gradient(135deg, ${pkg.color}22, ${pkg.color}44)` }}>
              <img src={selectedType === 'coins' ? coinImage : cashImage} alt={pkg.name} className="pp-card-img" />
              <h3 className="pp-card-name" style={{ color: pkg.color }}>{pkg.name}</h3>
            </div>
            <div className="pp-card-body">
              <p className="pp-card-value" style={{ color: pkg.color }}>{pkg.amount.toLocaleString('fa-IR')}</p>
              <p className="pp-card-label">{selectedType === 'coins' ? 'سکه' : 'اسکناس'}</p>
              <p className="pp-card-price" style={{ color: pkg.color }}>
                {pkg.price.toLocaleString('fa-IR')} <span className="currency">تومان</span>
              </p>
              <button className="pp-buy-btn" style={{ background: `linear-gradient(135deg, ${pkg.color}, ${pkg.color}cc)` }}>
                انتخاب و خرید
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default PackagePurchase;
