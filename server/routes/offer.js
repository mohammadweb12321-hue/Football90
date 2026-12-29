const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const OfferService = require('../services/OfferService');

// ---------- کال‌بک و وب‌هوک زرین‌پال (حتما قبل از /:id ثبت می‌شود) ----------
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function successHTML(message) {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>پرداخت موفق</title>
  <style>
    body { font-family: Tahoma, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f4f4f4; }
    .card { background: white; padding: 2.5rem; border-radius: 12px; box-shadow: 0 2px 12px rgba(0,0,0,0.1); text-align: center; max-width: 420px; }
    .icon { font-size: 4rem; }
    a { display: inline-block; margin-top: 1rem; padding: 0.6rem 1.4rem; background: #1976d2; color: white; text-decoration: none; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">✅</div>
    <h2>پرداخت با موفقیت انجام شد</h2>
    <p>${escapeHTML(message)}</p>
    <a href="/">بازگشت به سایت</a>
  </div>
</body>
</html>`;
}

function errorHTML(message) {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>خطای پرداخت</title>
  <style>
    body { font-family: Tahoma, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f4f4f4; }
    .card { background: white; padding: 2.5rem; border-radius: 12px; box-shadow: 0 2px 12px rgba(0,0,0,0.1); text-align: center; max-width: 420px; }
    .icon { font-size: 4rem; }
    a { display: inline-block; margin-top: 1rem; padding: 0.6rem 1.4rem; background: #d32f2f; color: white; text-decoration: none; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">❌</div>
    <h2>پرداخت انجام نشد</h2>
    <p>${escapeHTML(message)}</p>
    <a href="/">بازگشت به سایت</a>
  </div>
</body>
</html>`;
}

async function handleVerify(req, res) {
  try {
    const params = { ...req.query, ...req.body };
    const result = await OfferService.verifyOfferPayment(params.Authority, params.Status);
    res.send(successHTML(`بازیکنان آفر «${result.package && result.package.title ? result.package.title : ''}» به تیم شما اضافه شدند. (کد پیگیری: ${result.refId})`));
  } catch (error) {
    console.error('Error in offer payment verification:', error);
    res.send(errorHTML(error.message || 'خطای ناشناخته در تأیید پرداخت'));
  }
}

router.post('/verify', handleVerify);
router.get('/verify', handleVerify);

router.post('/webhook', async (req, res) => {
  try {
    const result = await OfferService.handleOfferWebhook(req.body);
    res.json(result);
  } catch (error) {
    console.error('Error in offer webhook:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ---------- آفرهای فعال (نمایش عمومی در صفحه اصلی) ----------
router.get('/active', async (req, res) => {
  try {
    const offers = await OfferService.getActiveOffers();
    res.json({ success: true, offers });
  } catch (error) {
    console.error('Error getting active offers:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت آفرها' });
  }
});

// ---------- ساخت آفر (فقط ادمین) ----------
router.post('/', authMiddleware(['admin']), async (req, res) => {
  try {
    const { title, description, playerIds, price, durationHours } = req.body;
    const offer = await OfferService.createOffer({ title, description, playerIds, price, durationHours });
    res.json({ success: true, message: 'آفر با موفقیت ایجاد شد', offer });
  } catch (error) {
    console.error('Error creating offer:', error);
    res.status(400).json({ success: false, msg: error.message });
  }
});

// ---------- لیست همه آفرها (فقط ادمین) ----------
router.get('/', authMiddleware(['admin']), async (req, res) => {
  try {
    const offers = await OfferService.listOffers();
    res.json({ success: true, offers });
  } catch (error) {
    console.error('Error listing offers:', error);
    res.status(500).json({ success: false, msg: 'خطا در دریافت لیست آفرها' });
  }
});

// ---------- حذف آفر (فقط ادمین) ----------
router.delete('/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    await OfferService.deleteOffer(req.params.id);
    res.json({ success: true, message: 'آفر حذف شد' });
  } catch (error) {
    res.status(400).json({ success: false, msg: error.message });
  }
});

// ---------- درخواست پرداخت آفر (کاربر - پول واقعی) ----------
router.post('/:id/payment', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { mobile, email } = req.body;
    const result = await OfferService.createOfferPayment(userId, req.params.id, mobile, email);
    res.json({
      success: true,
      paymentURL: result.paymentURL,
      authority: result.authority,
      transactionId: result.transactionId
    });
  } catch (error) {
    console.error('Error creating offer payment:', error);
    const isClientError = /یافت نشد|دستررس|منقضی|خالی/.test(error.message);
    res.status(isClientError ? 400 : 500).json({ success: false, message: error.message });
  }
});

// ---------- جزئیات یک آفر (برای صفحه پرداخت) ----------
router.get('/:id', async (req, res) => {
  try {
    const offer = await OfferService.getOfferById(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'آفر یافت نشد' });
    }
    res.json({ success: true, offer });
  } catch (error) {
    console.error('Error getting offer:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت آفر' });
  }
});

module.exports = router;
