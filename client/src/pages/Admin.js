import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/coatch.css';
import '../styles/admin.css';
import cashImage from '../images/cash.png';
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import api from '../services/api';
import { paymentService } from '../services/payment';

// Helper to decode JWT and check admin role
const decodeToken = (token) => {
  try {
    if (!token) return null;
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error('Token decode error:', e);
    return null;
  }
};

function Addmin() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeSection, setActiveSection] = useState('addPlayer');

  // State برای اضافه کردن بازیکن
  const [playerForm, setPlayerForm] = useState({
    name: '',
    position: '',
    images: [],
    skills: { power: 0, speed: 0, shot: 0, pass: 0, dribble: 0, defense: 0 },
    priceCoin: '',
    priceCash: ''
  });

  // State برای اضافه کردن مربی
  const [coachForm, setCoachForm] = useState({
    image: null,
    groupTraining: 0,
    individualTraining: 0,
    formations: 0,
    priceCoin: '',
    priceCash: ''
  });

  // State برای بن کردن
  const [banForm, setBanForm] = useState({
    searchQuery: '',
    foundUser: null,
    days: 1,
    message: ''
  });

  // State برای بررسی پرداخت
  const [paymentForm, setPaymentForm] = useState({
    searchQuery: '',
    transactions: []
  });

  // State برای ویرایش اکانت
  const [editForm, setEditForm] = useState({
    userId: '',
    user: null,
    email: '',
    username: '',
    password: '',
    teamName: '',
    stadiumName: '',
    teamDescription: ''
  });

  // State برای اهدای جایزه
  const [rewardForm, setRewardForm] = useState({
    recipientType: 'all',
    userId: '',
    foundUser: null,
    rewardType: 'coins',
    amount: 0
  });

  // State برای حذف
  const [deleteForm, setDeleteForm] = useState({
    searchQuery: '',
    foundItem: null,
    type: 'player' // player or coach
  });

  // State برای مدیریت سفارشات خرید (جدید)
  const [purchases, setPurchases] = useState([]);
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [purchaseError, setPurchaseError] = useState('');

  // state for cup management
  const [cupForm, setCupForm] = useState({
    name: '',
    entryFeeBanknotes: '',
    entryFeeCoins: '',
    rewardBanknotes: '',
    rewardCoins: '',
    maxTeams: 16
  });
  const [cups, setCups] = useState([]);
  const [cupLoading, setCupLoading] = useState(false);
  const [cupError, setCupError] = useState('');

  // Check admin status on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const decoded = decodeToken(token);
    console.log('[Admin] Token decoded:', decoded);
    if (!decoded || decoded.role !== 'admin') {
      setMessage('⚠️ شما ادمین نیستید. فقط ادمین‌ها می‌توانند این صفحه را ببینند.');
      console.warn('[Admin] User is not admin. Role:', decoded?.role);
    }
  }, []);

    useEffect(() => {
    if (activeSection === 'purchases') {
      fetchPurchases();
    }
    if (activeSection === 'cup') {
      fetchCups();
    }
    if (activeSection === 'offer') {
      loadOfferSection();
    }
  }, [activeSection]);

  // لود سفارشات خرید وقتی تب مربوطه فعال می‌شه
  useEffect(() => {
    if (activeSection === 'purchases') {
      fetchPurchases();
    }
    if (activeSection === 'cup') {
      fetchCups();
    }
  }, [activeSection]);

  const fetchPurchases = async () => {
    setPurchaseLoading(true);
    setPurchaseError('');
    try {
      const res = await api.get('/purchase/requests');

      if (res.data.success) {
        setPurchases(res.data.purchases || []);
      } else {
        setPurchaseError(res.data.message || 'خطا در بارگذاری سفارشات');
      }
    } catch (err) {
      setPurchaseError('خطا در ارتباط با سرور');
      console.error('Error fetching purchases:', err);
    } finally {
      setPurchaseLoading(false);
    }
  };

  const handleApprovePurchase = async (id) => {
    if (!window.confirm('آیا مطمئنی این سفارش را تایید می‌کنی؟')) return;

    setLoading(true);
    try {
      const res = await api.put(`/purchase/requests/${id}`, { status: 'approved' });

      if (res.data.success) {
        setMessage('سفارش تایید شد و سکه/اسکناس به کاربر اضافه شد');
        setPurchases(prev => prev.filter(p => p._id !== id));
      } else {
        setMessage(res.data.message || 'خطا در تایید سفارش');
      }
    } catch (err) {
      setMessage('خطا در تایید سفارش');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRejectPurchase = async (id) => {
    if (!window.confirm('آیا مطمئنی این سفارش را رد می‌کنی؟')) return;

    setLoading(true);
    try {
      const res = await api.put(`/purchase/requests/${id}`, { status: 'rejected' });

      if (res.data.success) {
        setMessage('سفارش رد شد');
        setPurchases(prev => prev.filter(p => p._id !== id));
      } else {
        setMessage(res.data.message || 'خطا در رد سفارش');
      }
    } catch (err) {
      setMessage('خطا در رد سفارش');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // توابع قبلی (بدون تغییر اساسی)
  const handlePlayerFormChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('skill_')) {
      const skillName = name.replace('skill_', '');
      setPlayerForm(prev => ({
        ...prev,
        skills: {
          ...prev.skills,
          [skillName]: parseInt(value) || 0
        }
      }));
    } else if (name.startsWith('image_')) {
      const file = e.target.files[0];
      const index = parseInt(name.split('_')[1], 10) - 1;
      if (file && index >= 0) {
        setPlayerForm(prev => {
          const images = [...prev.images];
          images[index] = file;
          return { ...prev, images };
        });
      }
    } else {
      setPlayerForm(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

 const handleAddPlayer = async (e) => {
  e.preventDefault();

  try {
    setLoading(true);
    setMessage('');

    const formData = new FormData();

    formData.append('name', playerForm.name);
    formData.append('position', playerForm.position);
    formData.append('skills', JSON.stringify(playerForm.skills));
    formData.append('priceCoin', playerForm.priceCoin);
    formData.append('priceCash', playerForm.priceCash);

    playerForm.images.forEach((image) => {
      if (image) formData.append('images', image);
    });

    if (!playerForm.images.some(Boolean)) {
      setMessage('❌ حداقل یک عکس برای بازیکن انتخاب کنید');
      setLoading(false);
      return;
    }

    const res = await api.post('/player/add', formData);

    if (res.data.success) {
      setMessage('✅ بازیکن با موفقیت ذخیره شد');
      setPlayerForm({
        name: '',
        position: '',
        images: [],
        skills: { power: 0, speed: 0, shot: 0, pass: 0, dribble: 0, defense: 0 },
        priceCoin: '',
        priceCash: ''
      });
    } else {
      setMessage(res.data.message);
    }

  } catch (error) {
    console.error(error);
    setMessage('❌ خطا در ذخیره بازیکن');
  } finally {
    setLoading(false);
  }
};

  // آفرهای ویژه
  const [offerForm, setOfferForm] = useState({
    title: '',
    description: '',
    price: '',
    durationHours: 48
  });
  const [shopPlayersForOffer, setShopPlayersForOffer] = useState([]);
  const [selectedOfferPlayers, setSelectedOfferPlayers] = useState([]);
  const [offers, setOffers] = useState([]);
  const [offerError, setOfferError] = useState('');
  const [offerLoading, setOfferLoading] = useState(false);

    // *********** offer management ***********
  const loadOfferSection = async () => {
    setOfferError('');
    setOfferLoading(true);
    try {
      const [playersRes, offersRes] = await Promise.all([
        api.get('/player/'),
        api.get('/offer')
      ]);
      if (playersRes.data.success) {
        setShopPlayersForOffer(playersRes.data.players || []);
      }
      if (offersRes.data.success) {
        setOffers(offersRes.data.offers || []);
      } else {
        setOfferError(offersRes.data.msg || offersRes.data.message || 'خطا در دریافت آفرها');
      }
    } catch (err) {
      console.error(err);
      setOfferError('خطا در بارگذاری (برای مدیریت آفر باید ادمین باشید)');
    } finally {
      setOfferLoading(false);
    }
  };

  const toggleOfferPlayer = (id) => {
    setSelectedOfferPlayers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedShopPlayers = shopPlayersForOffer.filter((p) =>
    selectedOfferPlayers.includes(p._id)
  );
  const selectedOriginalTotal = selectedShopPlayers.reduce(
    (sum, p) => sum + (p.priceCash || 0), 0
  );
  const offerPriceNum = Number(offerForm.price);

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    setOfferError('');
    if (!offerForm.title.trim()) {
      setOfferError('عنوان آفر الزامی است');
      return;
    }
    if (selectedOfferPlayers.length === 0) {
      setOfferError('حداقل یک بازیکن برای آفر انتخاب کنید');
      return;
    }
    if (!Number.isFinite(offerPriceNum) || offerPriceNum <= 0) {
      setOfferError('قیمت (تومان) باید عددی بزرگ‌تر از صفر باشد');
      return;
    }
    setOfferLoading(true);
    try {
      const res = await api.post('/offer', {
        title: offerForm.title,
        description: offerForm.description,
        playerIds: selectedOfferPlayers,
        price: offerPriceNum,
        durationHours: Number(offerForm.durationHours) || 48
      });
      if (res.data.success) {
        setOfferForm({ title: '', description: '', price: '', durationHours: 48 });
        setSelectedOfferPlayers([]);
        loadOfferSection();
      } else {
        setOfferError(res.data.msg || res.data.message || 'خطا در ایجاد آفر');
      }
    } catch (err) {
      console.error(err);
      setOfferError(err.response?.data?.msg || err.response?.data?.message || 'خطا در ایجاد آفر');
    } finally {
      setOfferLoading(false);
    }
  };

  const handleDeleteOffer = async (id) => {
    if (!window.confirm('این آفر حذف شود؟')) return;
    setOfferError('');
    try {
      const res = await api.delete(`/offer/${id}`);
      if (res.data.success) {
        loadOfferSection();
      } else {
        setOfferError(res.data.msg || res.data.message || 'خطا در حذف آفر');
      }
    } catch (err) {
      console.error(err);
      setOfferError(err.response?.data?.msg || err.response?.data?.message || 'خطا در حذف آفر');
    }
  };


 // *********** cup management ***********
 const fetchCups = async () => {
   setCupLoading(true);
   setCupError('');
   try {
     const res = await api.get('/cup');
     if (res.data.success) {
       setCups(res.data.cups || []);
     } else {
       setCupError(res.data.message || 'خطا در بارگذاری جام‌ها');
     }
   } catch (err) {
     setCupError('خطا در اتصال به سرور');
     console.error(err);
   } finally {
     setCupLoading(false);
   }
 };

 const handleCreateCup = async (e) => {
   e.preventDefault();
   setCupError('');
   setCupLoading(true);
   try {
     const res = await api.post('/cup/create', cupForm);
     if (res.data.success) {
       setCupForm({ name: '', entryFeeBanknotes: '', entryFeeCoins: '', rewardBanknotes: '', rewardCoins: '', maxTeams: 16 });
       fetchCups();
     } else {
       setCupError(res.data.message || 'خطا در ایجاد جام');
     }
   } catch (err) {
     setCupError('خطا در اتصال به سرور');
     console.error(err);
   } finally {
     setCupLoading(false);
   }
 };

 const handleStartCup = async (id) => {
   if (!window.confirm('می‌خواهید این جام را شروع کنید؟')) return;
   setCupError('');
   setCupLoading(true);
   try {
     const res = await api.put(`/cup/start/${id}`, {});
     if (res.data.success) {
       fetchCups();
     } else {
       setCupError(res.data.message || 'خطا در شروع جام');
     }
   } catch (err) {
     setCupError('خطا در اتصال به سرور');
     console.error(err);
   } finally {
     setCupLoading(false);
   }
 };

 const handleShowRegistrations = async (id) => {
   try {
     const res = await api.get(`/cup/${id}/registrations`);
     if (res.data.success) {
       const names = res.data.registrations.map(r => r.username + (r.teamName ? ` (${r.teamName})` : '')).join('\n');
       alert(names || 'هیچ ثبت‌نامی وجود ندارد');
     }
   } catch (err) {
     console.error(err);
     alert('خطا در دریافت لیست ثبت‌نام‌ها');
   }
 };

 const handleFinishCup = async (id) => {
   const winnerId = prompt('شناسه برنده را وارد کنید');
   if (!winnerId) return;
   setCupError('');
   setCupLoading(true);
   try {
     const res = await api.put(`/cup/finish/${id}`, { winnerId });
     if (res.data.success) {
       fetchCups();
     } else {
       setCupError(res.data.message || 'خطا در پایان جام');
     }
   } catch (err) {
     setCupError('خطا در اتصال به سرور');
     console.error(err);
   } finally {
     setCupLoading(false);
   }
 };

 // *********** end cup management ***********

 const handleAddCoach = async (e) => {
  e.preventDefault();

  try {
    setLoading(true);
    setMessage('');

    const formData = new FormData();

    formData.append('groupTraining', coachForm.groupTraining);
    formData.append('individualTraining', coachForm.individualTraining);
    formData.append('formations', coachForm.formations);
    formData.append('priceCoin', coachForm.priceCoin);
    formData.append('priceCash', coachForm.priceCash);

    if (!coachForm.image) {
      setMessage('❌ عکس مربی الزامی است');
      setLoading(false);
      return;
    }

    formData.append('image', coachForm.image);

    const res = await api.post('/coach/add', formData);

    if (res.data.success) {
      setMessage('✅ مربی با موفقیت اضافه شد');
      setCoachForm({
        image: null,
        groupTraining: 0,
        individualTraining: 0,
        formations: 0,
        priceCoin: '',
        priceCash: ''
      });
    } else {
      setMessage(res.data.message);
    }

  } catch (error) {
    console.error(error);
    setMessage('❌ خطا در اضافه کردن مربی');
  } finally {
    setLoading(false);
  }
};

  const handleSearchUser = async (query, type = 'ban') => {
    try {
      setLoading(true);
      // TODO: API call برای جستجوی کاربر
      if (type === 'ban') {
        setBanForm(prev => ({ ...prev, foundUser: { id: '123', username: query } }));
      } else if (type === 'payment') {
        const response = await paymentService.getTransactions(5);
        setPaymentForm(prev => ({ ...prev, transactions: response.transactions || [] }));
      } else if (type === 'edit') {
        setEditForm(prev => ({ ...prev, user: { id: '123', username: query, email: 'test@test.com' } }));
      }
    } catch (error) {
      setMessage('کاربر یافت نشد');
    } finally {
      setLoading(false);
    }
  };

  const handleBanUser = async () => {
    try {
      setLoading(true);
      setMessage('');
      // TODO: API call برای بن کردن
      setMessage(`✅ کاربر به مدت ${banForm.days} روز بن شد`);
      setBanForm({ searchQuery: '', foundUser: null, days: 1, message: '' });
    } catch (error) {
      setMessage('خطا در بن کردن کاربر');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async () => {
    try {
      setLoading(true);
      setMessage('');
      // TODO: API call برای به‌روزرسانی کاربر
      setMessage('✅ اطلاعات کاربر با موفقیت به‌روزرسانی شد');
    } catch (error) {
      setMessage('خطا در به‌روزرسانی اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  const handleGiveReward = async () => {
    try {
      setLoading(true);
      setMessage('');
      // TODO: API call برای اهدای جایزه
      setMessage(`✅ جایزه با موفقیت اهدا شد`);
      setRewardForm({
        recipientType: 'all',
        userId: '',
        foundUser: null,
        rewardType: 'coins',
        amount: 0
      });
    } catch (error) {
      setMessage('خطا در اهدای جایزه');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setLoading(true);
      setMessage('');
      // TODO: API call برای حذف
      setMessage(`✅ ${deleteForm.type === 'player' ? 'بازیکن' : 'مربی'} با موفقیت حذف شد`);
      setDeleteForm({ searchQuery: '', foundItem: null, type: 'player' });
    } catch (error) {
      setMessage('خطا در حذف');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container1">
      <div className="con1">
        <div className="main1">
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

          <div className="card263">
            {/* منوی تب‌ها */}
            <div style={{ 
              display: 'flex', 
              gap: '1rem', 
              marginBottom: '2rem', 
              flexWrap: 'wrap',
              overflowX: 'auto',
              paddingBottom: '10px'
            }}>
              <button 
                onClick={() => setActiveSection('addPlayer')} 
                className="button"
                style={{ background: activeSection === 'addPlayer' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'addPlayer' ? 'white' : '#000' }}
              >
                اضافه کردن بازیکن
              </button>
              <button 
                onClick={() => setActiveSection('addCoach')} 
                className="button"
                style={{ background: activeSection === 'addCoach' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'addCoach' ? 'white' : '#000' }}
              >
                اضافه کردن مربی
              </button>
              <button 
                onClick={() => setActiveSection('ban')} 
                className="button"
                style={{ background: activeSection === 'ban' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'ban' ? 'white' : '#000' }}
              >
                بن کردن
              </button>
              <button 
                onClick={() => setActiveSection('payment')} 
                className="button"
                style={{ background: activeSection === 'payment' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'payment' ? 'white' : '#000' }}
              >
                بررسی پرداخت
              </button>
              <button 
                onClick={() => setActiveSection('edit')} 
                className="button"
                style={{ background: activeSection === 'edit' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'edit' ? 'white' : '#000' }}
              >
                ویرایش اکانت
              </button>
              <button 
                onClick={() => setActiveSection('delete')} 
                className="button"
                style={{ background: activeSection === 'delete' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'delete' ? 'white' : '#000' }}
              >
                حذف از فروشگاه
              </button>
              <button 
                onClick={() => setActiveSection('reward')} 
                className="button"
                style={{ background: activeSection === 'reward' ? '#3b82f6' : '#e5e7eb', color: activeSection === 'reward' ? 'white' : '#000' }}
              >
                اهدای جایزه
              </button>
              <button 
                onClick={() => setActiveSection('cup')} 
                className="button"
                style={{ background: activeSection === 'cup' ? '#f59e0b' : '#e5e7eb', color: activeSection === 'cup' ? 'white' : '#000' }}
              >
                جام حذفی
              </button>
              <button 
                onClick={() => setActiveSection('purchases')} 
                className="button"
                style={{ background: activeSection === 'purchases' ? '#10b981' : '#e5e7eb', color: activeSection === 'purchases' ? 'white' : '#000' }}
              >
                مدیریت سفارشات خرید
              </button>
                            <button
                onClick={() => setActiveSection('offer')}
                className="button"
                style={{ background: activeSection === 'offer' ? '#f59e0b' : '#e5e7eb', color: activeSection === 'offer' ? 'white' : '#000' }}
              >
                آفر ویژه
              </button>

            </div>

            {/* بخش مدیریت سفارشات خرید */}
            {activeSection === 'purchases' && (
              <div className='card-container'>
                <h3 style={{ marginBottom: '20px', textAlign: 'center' }}>مدیریت سفارشات خرید کاربران</h3>

                {purchaseLoading ? (
                  <div style={{ textAlign: 'center', padding: '30px' }}>
                    <p>در حال بارگذاری سفارشات...</p>
                  </div>
                ) : purchaseError ? (
                  <div style={{ color: 'red', textAlign: 'center', padding: '20px' }}>
                    {purchaseError}
                  </div>
                ) : purchases.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', background: '#f8fafc', borderRadius: '12px' }}>
                    <p style={{ fontSize: '1.3rem', color: '#64748b' }}>هیچ سفارش در انتظار تایید وجود ندارد.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '1rem' }}>
                      <thead>
                        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #e5e7eb' }}>
                          <th style={{ padding: '14px', textAlign: 'center' }}>کاربر</th>
                          <th style={{ padding: '14px', textAlign: 'center' }}>نوع بسته</th>
                          <th style={{ padding: '14px', textAlign: 'center' }}>نام بسته</th>
                          <th style={{ padding: '14px', textAlign: 'center' }}>تعداد</th>
                          <th style={{ padding: '14px', textAlign: 'center' }}>قیمت</th>
                          <th style={{ padding: '14px', textAlign: 'center' }}>تاریخ درخواست</th>
                          <th style={{ padding: '14px', textAlign: 'center' }}>عملیات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchases.map(purchase => (
                          <tr key={purchase._id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              {purchase.userId?.username || purchase.userId || 'نامشخص'}
                            </td>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              {purchase.packageType === 'coins' ? 'سکه' : 'اسکناس'}
                            </td>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              {purchase.packageName}
                            </td>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              {purchase.amount.toLocaleString('fa-IR')}
                            </td>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              {purchase.price.toLocaleString('fa-IR')} تومان
                            </td>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              {new Date(purchase.createdAt).toLocaleString('fa-IR')}
                            </td>
                            <td style={{ padding: '14px', textAlign: 'center' }}>
                              <button 
                                onClick={() => handleApprovePurchase(purchase._id)}
                                style={{
                                  background: '#10b981',
                                  color: 'white',
                                  border: 'none',
                                  padding: '8px 16px',
                                  borderRadius: '8px',
                                  marginRight: '10px',
                                  cursor: 'pointer',
                                  fontWeight: '600'
                                }}
                              >
                                تایید
                              </button>
                              <button 
                                onClick={() => handleRejectPurchase(purchase._id)}
                                style={{
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  padding: '8px 16px',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontWeight: '600'
                                }}
                              >
                                رد
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* مدیریت جام حذفی */}
            {activeSection === 'cup' && (
              <div className='card-container'>
                <h5>مدیریت جام حذفی</h5>
                <div className="card">
                  <form onSubmit={handleCreateCup} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div className="input-group">
                      <label>نام جام:</label>
                      <input
                        type="text"
                        value={cupForm.name}
                        onChange={(e) => setCupForm(prev => ({ ...prev, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="input-group">
                      <label>هزینه ثبت‌نام (اسکناس):</label>
                      <input
                        type="number"
                        min="0"
                        value={cupForm.entryFeeBanknotes}
                        onChange={(e) => setCupForm(prev => ({ ...prev, entryFeeBanknotes: e.target.value }))}
                      />
                    </div>
                    <div className="input-group">
                      <label>هزینه ثبت‌نام (سکه):</label>
                      <input
                        type="number"
                        min="0"
                        value={cupForm.entryFeeCoins}
                        onChange={(e) => setCupForm(prev => ({ ...prev, entryFeeCoins: e.target.value }))}
                      />
                    </div>
                    <div className="input-group">
                      <label>جایزه (اسکناس):</label>
                      <input
                        type="number"
                        min="0"
                        value={cupForm.rewardBanknotes}
                        onChange={(e) => setCupForm(prev => ({ ...prev, rewardBanknotes: e.target.value }))}
                      />
                    </div>
                    <div className="input-group">
                      <label>جایزه (سکه):</label>
                      <input
                        type="number"
                        min="0"
                        value={cupForm.rewardCoins}
                        onChange={(e) => setCupForm(prev => ({ ...prev, rewardCoins: e.target.value }))}
                      />
                    </div>
                    <div className="input-group">
                      <label>حداکثر تیم‌ها:</label>
                      <input
                        type="number"
                        min="2"
                        value={cupForm.maxTeams}
                        onChange={(e) => setCupForm(prev => ({ ...prev, maxTeams: e.target.value }))}
                      />
                    </div>
                    <button className="button" disabled={cupLoading}>ایجاد جام</button>
                    {cupError && <p style={{ color: 'red' }}>{cupError}</p>}
                  </form>
                </div>
                {cups.length > 0 && (
                  <div className="card" style={{ marginTop: '20px' }}>
                    <h6>لیست جام‌ها</h6>
                    <table style={{ width: '100%', textAlign: 'left' }}>
                      <thead>
                        <tr>
                          <th>نام</th>
                          <th>وضعیت</th>
                          <th>شرکت‌کنندگان</th>
                          <th>عملیات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cups.map(c => (
                          <tr key={c._id}>
                            <td>{c.name}</td>
                            <td>{c.status}</td>
                            <td>{c.registered.length}</td>
                            <td>
                              <button onClick={() => handleShowRegistrations(c._id)} style={{marginRight:'5px'}}>ثبت‌نام‌ها</button>
                              {c.status === 'open' && (
                                <button onClick={() => handleStartCup(c._id)}>شروع</button>
                              )}
                              {c.status === 'in_progress' && (
                                <button onClick={() => handleFinishCup(c._id)}>پایان و اعلام برنده</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* اضافه کردن بازیکن */}
            {activeSection === 'addPlayer' && (
              <div className='card-container'>
                <h5>اضافه کردن بازیکن به فروشگاه</h5>
                <div className="card">
                  <form onSubmit={handleAddPlayer}>
                    <div className="input-group" style={{display: "flex", flexDirection:"column", gap: "10px", alignItems: "center"}}>
                      {[1, 2, 3].map((num) => (
                        <label key={num}>
                          <span role="img" aria-label="camera">📷</span> عکس {num}:
                          <input 
                            type="file" 
                            accept="image/*" 
                            name={`image_${num}`}
                            onChange={handlePlayerFormChange}
                          />
                        </label>
                      ))}
                    </div>
                    <hr/>
                    <div className="input-group">
                      <label>نام بازیکن:</label>
                      <input 
                        type="text" 
                        name="name"
                        value={playerForm.name}
                        onChange={handlePlayerFormChange}
                        placeholder="نام بازیکن را وارد کنید" 
                        required
                      />
                    </div>
                    <hr/>
                    <div className="input-group">
                      <label>پست:</label>
                      <select 
                        name="position"
                        value={playerForm.position}
                        onChange={handlePlayerFormChange}
                        required
                      >
                        <option value="" disabled>پست را انتخاب کنید</option>
                        <option value="GK">دروازه‌بان (GK)</option>
                        <option value="CB">مدافع مرکزی (CB)</option>
                        <option value="FB">مدافع کناری (FB)</option>
                        <option value="CM">هافبک میانی (CM)</option>
                        <option value="ST">مهاجم (ST)</option>
                      </select>
                    </div>
                    <hr/>
                    <div style={{fontWeight: "700", marginBottom: "8px"}}>
                      مشخصات قدرتی (از 0 تا 100):
                    </div>
                    <div className="input-group" style={{display: "flex", gap: "10px", flexWrap: "wrap"}}>
                      {Object.entries(playerForm.skills).map(([key, value]) => (
                        <div key={key} style={{flex: "1 1 120px"}}>
                          <label>{key === 'power' ? 'قدرت' : key === 'speed' ? 'سرعت' : key === 'shot' ? 'شوت' : key === 'pass' ? 'پاس' : key === 'dribble' ? 'دریبل' : 'توپ‌گیری'}:</label>
                          <input 
                            type="number" 
                            min="0" 
                            max="100" 
                            name={`skill_${key}`}
                            value={value}
                            onChange={handlePlayerFormChange}
                            placeholder="0 تا 100" 
                          />
                        </div>
                      ))}
                    </div>
                    <hr/>
                    <div className="input-group" style={{marginTop: "15px"}}>
                      <div className='ksp'>
                        <img src={Image200} alt="سکه"/>
                        <input 
                          type="number" 
                          name="priceCoin"
                          value={playerForm.priceCoin}
                          onChange={handlePlayerFormChange}
                          placeholder="قیمت سکه" 
                        />
                        <label>قیمت سکه:</label>
                      </div>
                    </div>
                    <div className='ksp'>
                      <img src={cashImage} alt="اسکناس"/>
                      <input 
                        type="number" 
                        name="priceCash"
                        value={playerForm.priceCash}
                        onChange={handlePlayerFormChange}
                        placeholder="قیمت اسکناس" 
                      />
                      <label>قیمت اسکناس:</label>
                    </div>
                    <button type="submit" className="button" disabled={loading}>
                      {loading ? 'در حال اضافه کردن...' : 'اضافه کردن'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* اضافه کردن مربی */}
            {activeSection === 'addCoach' && (
              <div className='card-container'>
                <h3>اضافه کردن سرمربی به فروشگاه</h3>
                <div className="card">
                  <form onSubmit={handleAddCoach}>
                    <div className='lks'>
                      <label>عکس سرمربی:</label>
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => setCoachForm(prev => ({ ...prev, image: e.target.files[0] }))}
                      />
                    </div>
                    <hr/>
                    <div className="input-group">
                      <label>انجام تمرین گروهی (تعداد نفرات):</label>
                      <input 
                        type="number" 
                        min="0" 
                        name="groupTraining"
                        value={coachForm.groupTraining}
                        onChange={(e) => setCoachForm(prev => ({ ...prev, groupTraining: parseInt(e.target.value) || 0 }))}
                        placeholder="مثلاً 5 نفر" 
                      />
                    </div>
                    <div className="input-group">
                      <label>انجام تمرین اختصاصی (تعداد نفرات):</label>
                      <input 
                        type="number" 
                        min="0" 
                        name="individualTraining"
                        value={coachForm.individualTraining}
                        onChange={(e) => setCoachForm(prev => ({ ...prev, individualTraining: parseInt(e.target.value) || 0 }))}
                        placeholder="مثلاً 3 نفر" 
                      />
                    </div>
                    <div className="input-group">
                      <label>ساخت ترکیب‌های انتخابی (تعداد):</label>
                      <input 
                        type="number" 
                        min="0" 
                        name="formations"
                        value={coachForm.formations}
                        onChange={(e) => setCoachForm(prev => ({ ...prev, formations: parseInt(e.target.value) || 0 }))}
                        placeholder="تعداد ترکیب" 
                      />
                    </div>
                    <hr/>
                    <div className='ksp'>
                      <img src={Image200} alt="سکه"/>
                      <input 
                        type="number" 
                        name="priceCoin"
                        value={coachForm.priceCoin}
                        onChange={(e) => setCoachForm(prev => ({ ...prev, priceCoin: e.target.value }))}
                        placeholder="قیمت سکه" 
                      />
                      <label>قیمت سکه:</label>
                    </div>
                    <div className='ksp'>
                      <img src={cashImage} alt="اسکناس"/>
                      <input 
                        type="number" 
                        name="priceCash"
                        value={coachForm.priceCash}
                        onChange={(e) => setCoachForm(prev => ({ ...prev, priceCash: e.target.value }))}
                        placeholder="قیمت اسکناس" 
                      />
                      <label>قیمت اسکناس:</label>
                    </div>
                    <button type="submit" className="button" disabled={loading}>
                      {loading ? 'در حال اضافه کردن...' : 'اضافه کردن'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* بن کردن */}
            {activeSection === 'ban' && (
              <div className='card-container'>
                <h3>بن کردن بازیکن</h3>
                <div className="card">
                  <div className="input-group">
                    <label>آی‌دی یا نام بازیکن:</label>
                    <input 
                      type="text" 
                      value={banForm.searchQuery}
                      onChange={(e) => setBanForm(prev => ({ ...prev, searchQuery: e.target.value }))}
                      placeholder="آی‌دی یا نام بازیکن را وارد کنید" 
                    />
                    <button 
                      className="button" 
                      style={{ marginTop: "8px" }}
                      onClick={() => handleSearchUser(banForm.searchQuery, 'ban')}
                      disabled={loading}
                    >
                      {loading ? 'در حال جستجو...' : 'جستجو'}
                    </button>
                  </div>
                  {banForm.foundUser && (
                    <div className="input-group" style={{ marginTop: "15px" }}>
                      <p>نام بازیکن: {banForm.foundUser.username}</p>
                      <p>وضعیت فعلی بن: فعال</p>
                    </div>
                  )}
                  {banForm.foundUser && (
                    <>
                      <div className="input-group" style={{ marginTop: "10px" }}>
                        <label>تعداد روزهای بن شدن:</label>
                        <input 
                          type="number" 
                          min="1" 
                          value={banForm.days}
                          onChange={(e) => setBanForm(prev => ({ ...prev, days: parseInt(e.target.value) || 1 }))}
                          placeholder="تعداد روزها" 
                        />
                      </div>
                      <div className="input-group">
                        <label>پیام برای بازیکن (اختیاری):</label>
                        <textarea 
                          rows={3} 
                          value={banForm.message}
                          onChange={(e) => setBanForm(prev => ({ ...prev, message: e.target.value }))}
                          placeholder="پیام خود را وارد کنید" 
                        />
                      </div>
                      <button className="button" onClick={handleBanUser} disabled={loading}>
                        {loading ? 'در حال ارسال...' : 'ارسال بن'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* بررسی پرداخت */}
            {activeSection === 'payment' && (
              <div className='card-container'>
                <h3>بررسی پرداخت‌ها بازیکن</h3>
                <div className="card">
                  <div className="input-group">
                    <label>آی‌دی یا نام بازیکن:</label>
                    <input 
                      type="text" 
                      value={paymentForm.searchQuery}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, searchQuery: e.target.value }))}
                      placeholder="آی‌دی یا نام بازیکن را وارد کنید" 
                    />
                    <button 
                      className="button" 
                      style={{ marginTop: "8px" }}
                      onClick={() => handleSearchUser(paymentForm.searchQuery, 'payment')}
                      disabled={loading}
                    >
                      {loading ? 'در حال جستجو...' : 'نمایش پرداخت‌ها'}
                    </button>
                  </div>
                  {paymentForm.transactions.length > 0 && (
                    <div className="payment-history" style={{ marginTop: "15px" }}>
                      <div>
                        <strong>تعداد کل خریدها: </strong>{paymentForm.transactions.length}
                      </div>
                      <div style={{ marginTop: "8px", fontWeight: "700" }}>آخرین ۵ خرید:</div>
                      <ul>
                        {paymentForm.transactions.slice(0, 5).map((transaction, idx) => (
                          <li key={idx}>
                            تاریخ: {new Date(transaction.createdAt).toLocaleDateString('fa-IR')} - 
                            مبلغ: {transaction.amount?.toLocaleString()} تومان
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ویرایش اکانت */}
            {activeSection === 'edit' && (
              <div className='card-container'>
                <h3>ویرایش اطلاعات اکانت</h3>
                <div className="card">
                  <div className="input-group">
                    <label>آی‌دی کاربر:</label>
                    <input 
                      type="text" 
                      value={editForm.userId}
                      onChange={(e) => setEditForm(prev => ({ ...prev, userId: e.target.value }))}
                      placeholder="آی‌دی کاربر را وارد کنید" 
                    />
                    <button 
                      className="button" 
                      style={{ marginTop: "8px" }}
                      onClick={() => handleSearchUser(editForm.userId, 'edit')}
                      disabled={loading}
                    >
                      {loading ? 'در حال جستجو...' : 'جستجو'}
                    </button>
                  </div>
                  {editForm.user && (
                    <div style={{ marginTop: "20px" }}>
                      <div className="input-group" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <label style={{ flex: "0 0 80px" }}>ایمیل:</label>
                        <input 
                          type="email" 
                          value={editForm.email}
                          onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                          placeholder="ایمیل" 
                          style={{ flex: "1" }} 
                        />
                      </div>
                      <div className="input-group">
                        <label>نام کاربری:</label>
                        <input 
                          type="text" 
                          value={editForm.username}
                          onChange={(e) => setEditForm(prev => ({ ...prev, username: e.target.value }))}
                          placeholder="نام کاربری" 
                        />
                      </div>
                      <div className="input-group">
                        <label>رمز عبور:</label>
                        <input 
                          type="password" 
                          value={editForm.password}
                          onChange={(e) => setEditForm(prev => ({ ...prev, password: e.target.value }))}
                          placeholder="رمز عبور (خالی بگذارید برای عدم تغییر)" 
                        />
                      </div>
                      <div className="input-group">
                        <label>نام تیم:</label>
                        <input 
                          type="text" 
                          value={editForm.teamName}
                          onChange={(e) => setEditForm(prev => ({ ...prev, teamName: e.target.value }))}
                          placeholder="نام تیم" 
                        />
                      </div>
                      <div className="input-group">
                        <label>نام ورزشگاه:</label>
                        <input 
                          type="text" 
                          value={editForm.stadiumName}
                          onChange={(e) => setEditForm(prev => ({ ...prev, stadiumName: e.target.value }))}
                          placeholder="نام ورزشگاه" 
                        />
                      </div>
                      <div className="input-group">
                        <label>توضیحات تیم:</label>
                        <textarea 
                          rows={3} 
                          value={editForm.teamDescription}
                          onChange={(e) => setEditForm(prev => ({ ...prev, teamDescription: e.target.value }))}
                          placeholder="توضیحات تیم" 
                        />
                      </div>
                      <button className="button" onClick={handleUpdateUser} disabled={loading}>
                        {loading ? 'در حال ذخیره...' : 'ثبت تغییرات'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* حذف از فروشگاه */}
            {activeSection === 'delete' && (
              <>
                <div className='card-container'>
                  <h3>حذف بازیکن از فروشگاه</h3>
                  <div className="card">
                    <div className="input-group">
                      <label>نام بازیکن:</label>
                      <input 
                        type="text" 
                        value={deleteForm.searchQuery}
                        onChange={(e) => setDeleteForm(prev => ({ ...prev, searchQuery: e.target.value, type: 'player' }))}
                        placeholder="نام بازیکن را وارد کنید" 
                      />
                      <button 
                        className="button" 
                        style={{ marginTop: "8px" }}
                        onClick={() => handleSearchUser(deleteForm.searchQuery, 'delete')}
                        disabled={loading}
                      >
                        {loading ? 'در حال جستجو...' : 'جستجو'}
                      </button>
                    </div>
                    {deleteForm.foundItem && (
                      <div className="input-group" style={{ marginTop: "12px" }}>
                        <p>نام بازیکن: {deleteForm.foundItem.name}</p>
                        <p>وضعیت: در فروشگاه</p>
                      </div>
                    )}
                    {deleteForm.foundItem && (
                      <button className="button" onClick={handleDelete} disabled={loading}>
                        {loading ? 'در حال حذف...' : 'حذف بازیکن'}
                      </button>
                    )}
                  </div>
                </div>
                <div className='card-container'>
                  <h3>حذف سرمربی از فروشگاه</h3>
                  <div className="card">
                    <div className="input-group">
                      <label>نام سرمربی:</label>
                      <input 
                        type="text" 
                        value={deleteForm.type === 'coach' ? deleteForm.searchQuery : ''}
                        onChange={(e) => setDeleteForm(prev => ({ ...prev, searchQuery: e.target.value, type: 'coach' }))}
                        placeholder="نام سرمربی را وارد کنید" 
                      />
                      <button 
                        className="button" 
                        style={{ marginTop: "8px" }}
                        onClick={() => handleSearchUser(deleteForm.searchQuery, 'delete')}
                        disabled={loading}
                      >
                        {loading ? 'در حال جستجو...' : 'جستجو'}
                      </button>
                    </div>
                    {deleteForm.foundItem && deleteForm.type === 'coach' && (
                      <div className="input-group" style={{ marginTop: "12px" }}>
                        <p>نام سرمربی: {deleteForm.foundItem.name}</p>
                        <p>وضعیت: در فروشگاه</p>
                      </div>
                    )}
                    {deleteForm.foundItem && deleteForm.type === 'coach' && (
                      <button className="button" onClick={handleDelete} disabled={loading}>
                        {loading ? 'در حال حذف...' : 'حذف سرمربی'}
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* اهدای جایزه */}
            {activeSection === 'reward' && (
              <div className='card-container'>
                <h3>اهدا جایزه به بازیکن</h3>
                <div className="card">
                  <div className="input-group">
                    <label>انتخاب گیرندگان جایزه:</label>
                    <select 
                      value={rewardForm.recipientType}
                      onChange={(e) => setRewardForm(prev => ({ ...prev, recipientType: e.target.value }))}
                    >
                      <option value="all">همه کاربران</option>
                      <option value="specific">کاربران خاص</option>
                    </select>
                  </div>
                  {rewardForm.recipientType === 'specific' && (
                    <>
                      <div className="input-group">
                        <label>جستجوی آی‌دی کاربر:</label>
                        <input 
                          type="text" 
                          value={rewardForm.userId}
                          onChange={(e) => setRewardForm(prev => ({ ...prev, userId: e.target.value }))}
                          placeholder="آی‌دی کاربر" 
                        />
                        <button 
                          className="button" 
                          style={{ marginTop: "8px" }}
                          onClick={() => handleSearchUser(rewardForm.userId, 'reward')}
                          disabled={loading}
                        >
                          {loading ? 'در حال جستجو...' : 'جستجو'}
                        </button>
                      </div>
                      {rewardForm.foundUser && (
                        <div className="input-group" style={{ marginTop: "10px", backgroundColor: "#f1f1f1", padding: "10px", borderRadius: "6px" }}>
                          <p>نتیجه جستجو: {rewardForm.foundUser.username}</p>
                        </div>
                      )}
                    </>
                  )}
                  <div className="input-group" style={{ marginTop: "15px" }}>
                    <label>نوع جایزه:</label>
                    <select 
                      value={rewardForm.rewardType}
                      onChange={(e) => setRewardForm(prev => ({ ...prev, rewardType: e.target.value }))}
                    >
                      <option value="coins">سکه</option>
                      <option value="diamonds">دیاموند</option>
                      <option value="points">امتیاز</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>مقدار:</label>
                    <input 
                      type="number" 
                      value={rewardForm.amount}
                      onChange={(e) => setRewardForm(prev => ({ ...prev, amount: parseInt(e.target.value) || 0 }))}
                      placeholder="مقدار جایزه" 
                    />
                  </div>
                  <button className="button" style={{ marginTop: "15px" }} onClick={handleGiveReward} disabled={loading}>
                    {loading ? 'در حال اهدا...' : 'اهدا جایزه'}
                  </button>
                </div>
              </div>
            )}

{/* بخش آفرهای ویژه */}
            {activeSection === 'offer' && (
              <div className='card-container'>
                <h3 style={{ marginBottom: '20px', textAlign: 'center' }}>مدیریت آفرهای ویژه</h3>

                <div style={{ marginBottom: '2rem' }}>
                  <h4 className="mb-3">ساخت آفر جدید</h4>
                  <form onSubmit={handleCreateOffer}>
                    <div className="row g-3" style={{ direction: 'rtl' }}>
                      <div className="col-md-6">
                        <label className="form-label">عنوان آفر *</label>
                        <input
                          type="text"
                          className="form-control"
                          value={offerForm.title}
                          onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                          placeholder="مثال: آفر نیم‌قیمتی: ۳ ستاره + ۲ ستاره"
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">توضیحات (اختیاری)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={offerForm.description}
                          onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                          placeholder="توضیح کوتاه برای نمایش به کاربر"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">قیمت آفر (تومان) *</label>
                        <input
                          type="number"
                          className="form-control"
                          value={offerForm.price}
                          onChange={(e) => setOfferForm({ ...offerForm, price: e.target.value })}
                          min="1"
                          placeholder="مثال: 150000"
                          required
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">مدت اعتبار (ساعت)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={offerForm.durationHours}
                          onChange={(e) => setOfferForm({ ...offerForm, durationHours: e.target.value })}
                          min="1"
                        />
                      </div>
                    </div>

                    <label className="form-label mt-3 d-block">
                      بازیکنان این آفر * (انتخاب با کلیک)
                    </label>
                    <div
                      style={{
                        maxHeight: '220px',
                        overflowY: 'auto',
                        border: '1px solid #ddd',
                        borderRadius: '6px'
                      }}
                    >
                      {shopPlayersForOffer.length === 0 ? (
                        <p className="text-center mb-0" style={{ color: '#666', padding: '0.75rem' }}>
                          بازیکنی در فروشگاه نیست
                        </p>
                      ) : (
                        shopPlayersForOffer.map((p) => (
                          <div
                            key={p._id}
                            onClick={() => toggleOfferPlayer(p._id)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '0.5rem 0.75rem',
                              cursor: 'pointer',
                              borderBottom: '1px solid #eee',
                              background: selectedOfferPlayers.includes(p._id) ? '#fff3cd' : 'white'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={selectedOfferPlayers.includes(p._id)}
                              readOnly
                            />
                            {p.imageUrl && (
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                style={{ width: '32px', height: '32px', objectFit: 'cover', borderRadius: '4px' }}
                              />
                            )}
                            <span className="flex-grow-1">{p.name} ({p.position})</span>
                            <span style={{ color: '#666', fontSize: '0.85rem' }}>
                              {(p.priceCash || 0).toLocaleString()} تومان
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <div style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>
                      <span>
                        قیمت عادی بازیکن‌های انتخابی:{' '}
                        <strong>{selectedOriginalTotal.toLocaleString()} تومان</strong>
                      </span>
                      {offerPriceNum > 0 && selectedOriginalTotal > 0 && (
                        <span style={{ marginRight: '1rem', color: offerPriceNum < selectedOriginalTotal ? '#28a745' : '#d32f2f' }}>
                          {offerPriceNum < selectedOriginalTotal
                            ? `تخفیف: ${(selectedOriginalTotal - offerPriceNum).toLocaleString()} تومان`
                            : '⚠️ قیمت آفر بیشتر از قیمت عادی است!'}
                        </span>
                      )}
                    </div>

                    {offerError && (
                      <div className="alert alert-danger mt-3" role="alert">{offerError}</div>
                    )}

                    <button
                      type="submit"
                      className="btn btn-primary mt-3"
                      disabled={offerLoading}
                    >
                      {offerLoading ? 'در حال ثبت...' : 'ساخت آفر'}
                    </button>
                  </form>
                </div>

                <h4 className="mb-3">لیست آفرها</h4>
                {offerLoading ? (
                  <p style={{ color: '#666' }}>در حال بارگذاری...</p>
                ) : offers.length === 0 ? (
                  <p style={{ color: '#666' }}>هنوز آفری ساخته نشده است.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-striped">
                      <thead>
                        <tr>
                          <th>عنوان</th>
                          <th>بازیکن‌ها</th>
                          <th>قیمت عادی</th>
                          <th>قیمت آفر</th>
                          <th>انقضا</th>
                          <th>وضعیت</th>
                          <th>عملیات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {offers.map((offer) => (
                          <tr key={offer._id}>
                            <td>{offer.title}</td>
                            <td>
                              {(offer.players || []).map((p) => p.name).join('، ') || '-'}
                            </td>
                            <td>{(offer.originalTotal || 0).toLocaleString()} تومان</td>
                            <td><strong>{(offer.price || 0).toLocaleString()} تومان</strong></td>
                            <td>{new Date(offer.expiresAt).toLocaleString('fa-IR')}</td>
                            <td>
                              {offer.status === 'sold' ? (
                                <span className="badge bg-success">فروخته شد</span>
                              ) : offer.isExpired ? (
                                <span className="badge bg-secondary">منقضی شد</span>
                              ) : (
                                <span className="badge bg-primary">فعال</span>
                              )}
                            </td>
                            <td>
                              {offer.status !== 'sold' && (
                                <button
                                  className="btn btn-sm btn-danger"
                                  onClick={() => handleDeleteOffer(offer._id)}
                                >
                                  حذف
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

export default Addmin;