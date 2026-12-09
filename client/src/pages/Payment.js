import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { paymentService } from '../services/payment';
import { offerService } from '../services/offerService';


const Payment = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [packageItem, setPackageItem] = useState(null);
  const [offer, setOffer] = useState(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    phone: '',
    description: ''
  });

    useEffect(() => {
    const offerId = searchParams.get('offer');
    const packageId = searchParams.get('packageId');

    if (offerId) {
      loadOffer(offerId);
      return;
    }
    if (!packageId) {
      navigate('/shop');
      return;
    }
    loadPackage(packageId);
  }, [searchParams]);

  const loadOffer = async (offerId) => {
    try {
      setLoading(true);
      const response = await offerService.getOffer(offerId);
      if (response && response.success && response.offer) {
        const o = response.offer;
        if (o.status !== 'active' || new Date(o.expiresAt) <= new Date()) {
          alert('متاسفانه این آفر دیگر در دسترس نیست');
          navigate('/');
          return;
        }
        setOffer(o);
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error('Error loading offer:', error);
      navigate('/');
    } finally {
      setLoading(false);
    }
  };


  const loadPackage = async (packageId) => {
    try {
      const response = await paymentService.getPackages();
      const allPackages = [
        ...response.packages.coins,
        ...response.packages.banknotes,
        ...response.packages.special
      ];
      const selected = allPackages.find(pkg => pkg.id === parseInt(packageId));
      
      if (selected) {
        setPackageItem(selected);
      } else {
        navigate('/shop');
      }
    } catch (error) {
      console.error('Error loading package:', error);
      navigate('/shop');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUserData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if ((!packageItem && !offer) || processing) return;

    // اعتبارسنجی ساده
    if (!userData.name || !userData.phone) {
      alert('لطفا نام و شماره تماس را وارد کنید');
      return;
    }

    setProcessing(true);
    try {
      let response;
      if (offer) {
        // آفر ویژه: فقط پرداخت واقعی از طریق درگاه
        response = await offerService.createOfferPayment(offer._id, {
          name: userData.name,
          email: userData.email,
          phone: userData.phone
        });
      } else {
        response = await paymentService.createPayment(
          packageItem.id,
          userData
        );
      }

      if (response.success && response.paymentURL) {
        // هدایت به درگاه پرداخت
        window.location.href = response.paymentURL;
      } else {
        alert(response.message || 'خطا در اتصال به درگاه پرداخت');
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert(error.response?.data?.message || 'خطا در پرداخت');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    navigate(offer ? '/' : '/shop');
  };

  if (loading || (!packageItem && !offer)) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '50vh',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔄</div>
        <p>در حال بارگذاری...</p>
      </div>
    );
  }

  if (!packageItem && !offer) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '2rem',
        direction: 'rtl'
      }}>
        <h2>❌ مورد مورد نظر یافت نشد</h2>
        <button 
          onClick={() => navigate('/')}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            marginTop: '1rem'
          }}
        >
          بازگشت به صفحه اصلی
        </button>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '2rem',
      maxWidth: '800px',
      margin: '0 auto',
      direction: 'rtl'
    }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '2rem',
        borderBottom: '1px solid #ddd',
        paddingBottom: '1rem'
      }}>
        <h1 style={{ margin: 0 }}>💳 پرداخت</h1>
        <button 
          onClick={handleCancel}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          ↩️ بازگشت
        </button>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '2rem'
      }}>
        {/* خلاصه سفارش */}
        <div style={{
          backgroundColor: '#f8f9fa',
          padding: '1.5rem',
          borderRadius: '8px',
          border: '1px solid #dee2e6'
        }}>
          <h3 style={{ marginTop: 0 }}>خلاصه سفارش</h3>
          {offer ? (
            <div style={{ lineHeight: '2' }}>
              <p><strong>آفر ویژه:</strong> {offer.title}</p>
              <p><strong>بازیکن‌ها ({(offer.players || []).length}):</strong></p>
              <ul style={{ margin: '0 0 0.5rem 1rem', paddingLeft: '1rem' }}>
                {(offer.players || []).map((p) => (
                  <li key={p._id}>
                    {p.name} ({p.position})
                  </li>
                ))}
              </ul>
              {offer.originalTotal > 0 && (
                <p style={{ color: '#888', textDecoration: 'line-through' }}>
                  قیمت عادی: {offer.originalTotal.toLocaleString()} تومان
                </p>
              )}
              <p>
                <strong>مبلغ قابل پرداخت:</strong>{' '}
                <span style={{ color: '#d32f2f', fontSize: '1.1rem' }}>
                  {offer.price.toLocaleString()} تومان
                </span>
              </p>
              <p style={{ fontSize: '0.85rem', color: '#666', marginBottom: 0 }}>
                ⚠️ این آفر فقط با پول واقعی (درگاه بانکی) قابل خرید است و به صورت تک‌بار عرضه می‌شود.
              </p>
            </div>
          ) : (
            <div style={{ lineHeight: '2' }}>
              <p><strong>پکیج:</strong> {packageItem.description}</p>
              <p><strong>مبلغ:</strong> {packageItem.price.toLocaleString()} تومان</p>
              {packageItem.coins && (
                <p><strong>سکه:</strong> {packageItem.coins.toLocaleString()} 🪙</p>
              )}
              {packageItem.banknotes && (
                <p><strong>اسکناس:</strong> {packageItem.banknotes.toLocaleString()} 🎫</p>
              )}
            </div>
          )}
        </div>

        {/* فرم پرداخت */}
        <div style={{
          backgroundColor: 'white',
          padding: '1.5rem',
          borderRadius: '8px',
          border: '1px solid #dee2e6'
        }}>
          <h3 style={{ marginTop: 0 }}>اطلاعات پرداخت</h3>
          <form onSubmit={handlePayment}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                نام و نام خانوادگی *
              </label>
              <input
                type="text"
                name="name"
                value={userData.name}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px'
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                ایمیل
              </label>
              <input
                type="email"
                name="email"
                value={userData.email}
                onChange={handleInputChange}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px'
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                شماره تماس *
              </label>
              <input
                type="tel"
                name="phone"
                value={userData.phone}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px'
                }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                توضیحات (اختیاری)
              </label>
              <textarea
                name="description"
                value={userData.description}
                onChange={handleInputChange}
                rows="3"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  resize: 'vertical'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                type="submit"
                disabled={processing}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: processing ? '#6c757d' : '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: processing ? 'not-allowed' : 'pointer',
                  fontSize: '1rem'
                }}
              >
                {processing ? 'در حال پردازش...' : '💳 پرداخت'}
              </button>
              
              <button
                type="button"
                onClick={handleCancel}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Payment;
