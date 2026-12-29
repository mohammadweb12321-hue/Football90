const PaymentService = require('../services/PaymentService');
const { PAYMENT_PACKAGES } = require('../config/zarinpal');

class PaymentController {
  static async getPackages(req, res) {
    return res.json({ success: true, packages: PAYMENT_PACKAGES });
  }

  static async createPayment(req, res) {
    try {
      const { packageId, mobile, phone, email } = req.body || {};
      const userId = req.user?.id || req.user?._id;
      if (!userId) return res.status(401).json({ success: false, message: 'احراز هویت لازم است' });
      if (packageId === undefined || packageId === null || packageId === '') {
        return res.status(400).json({ success: false, message: 'شناسه پکیج الزامی است' });
      }

      const result = await PaymentService.createPaymentRequest(userId, packageId, mobile || phone || null, email || null);
      return res.json({ success: true, ...result });
    } catch (error) {
      console.error('Create payment error:', error.message);
      return res.status(400).json({ success: false, message: error.message || 'خطا در ایجاد پرداخت' });
    }
  }

  static async verifyPayment(req, res) {
    try {
      const params = req.method === 'GET' ? req.query : req.body;
      const authority = params?.Authority || params?.authority;
      const status = params?.Status || params?.status;
      const result = await PaymentService.verifyPayment(authority, status);

      if (req.method === 'POST') {
        return res.json({ success: true, ...result });
      }
      return res.status(200).send(`<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>نتیجه پرداخت</title></head>
<body style="font-family:Tahoma,Arial;text-align:center;padding:40px">
<h1>پرداخت با موفقیت تأیید شد</h1>
<p>شناسه پیگیری: <strong>${String(result.refId || '-').replace(/[<>&"]/g, '')}</strong></p>
<p>مبلغ: <strong>${Number(result.amount || 0).toLocaleString('fa-IR')} تومان</strong></p>
<p>موجودی حساب به‌روزرسانی شد. می‌توانید این پنجره را ببندید.</p>
</body></html>`);
    } catch (error) {
      console.error('Verify payment error:', error.message);
      if (req.method === 'POST') {
        return res.status(400).json({ success: false, message: error.message || 'تأیید پرداخت ناموفق بود' });
      }
      return res.status(400).send(`<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>خطا در پرداخت</title></head>
<body style="font-family:Tahoma,Arial;text-align:center;padding:40px">
<h1>تأیید پرداخت ناموفق بود</h1><p>${String(error.message || 'خطای نامشخص').replace(/[<>&"]/g, '')}</p>
</body></html>`);
    }
  }

  static async webhook(req, res) {
    try {
      const authority = req.body?.Authority || req.body?.authority;
      const status = req.body?.Status || req.body?.status;
      const result = await PaymentService.verifyPayment(authority, status);
      return res.json({ success: true, alreadyProcessed: !!result.alreadyProcessed });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message || 'وب‌هوک نامعتبر است' });
    }
  }

  static async getTransactions(req, res) {
    try {
      const userId = req.user?.id || req.user?._id;
      const transactions = await PaymentService.getUserTransactions(userId, req.query.limit);
      return res.json({ success: true, transactions });
    } catch (error) {
      console.error('Get transactions error:', error.message);
      return res.status(500).json({ success: false, message: 'خطا در دریافت تاریخچه تراکنش‌ها' });
    }
  }

  static async getTransactionStatus(req, res) {
    try {
      const userId = req.user?.id || req.user?._id;
      const transaction = await PaymentService.getTransactionStatus(req.params.transactionId, userId);
      if (!transaction) return res.status(404).json({ success: false, message: 'تراکنش یافت نشد' });
      return res.json({ success: true, transaction });
    } catch (error) {
      console.error('Get transaction status error:', error.message);
      return res.status(500).json({ success: false, message: 'خطا در دریافت وضعیت تراکنش' });
    }
  }
}

module.exports = PaymentController;
