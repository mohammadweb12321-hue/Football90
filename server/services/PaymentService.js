const mongoose = require('mongoose');
const axios = require('axios');
const Transaction = require('../models/Transaction');
const User = require('../models/user');
const { ZARINPAL_CONFIG, PAYMENT_PACKAGES } = require('../config/zarinpal');

class PaymentService {
  static findPackageById(packageId) {
    const id = Number.parseInt(packageId, 10);
    if (!Number.isInteger(id)) return null;
    const allPackages = [
      ...PAYMENT_PACKAGES.coins,
      ...PAYMENT_PACKAGES.banknotes,
      ...PAYMENT_PACKAGES.special
    ];
    return allPackages.find((item) => item.id === id) || null;
  }

  static async createPaymentRequest(userId, packageId, mobile = null, email = null) {
    const user = await User.findById(userId).select('_id teamName email');
    if (!user) throw new Error('کاربر یافت نشد');

    const packageItem = this.findPackageById(packageId);
    if (!packageItem) throw new Error('پکیج مورد نظر یافت نشد');

    if (!ZARINPAL_CONFIG.merchantId || ZARINPAL_CONFIG.merchantId.includes('xxxx')) {
      throw new Error('شناسه پذیرنده زرین‌پال در تنظیمات سرور ثبت نشده است');
    }
    if (process.env.NODE_ENV === 'production' && /localhost|127\.0\.0\.1/i.test(ZARINPAL_CONFIG.callbackURL)) {
      throw new Error('آدرس بازگشت پرداخت در محیط production تنظیم نشده است');
    }

    const transaction = await Transaction.create({
      user: user._id,
      amount: packageItem.price,
      package: packageItem,
      status: 'pending'
    });

    try {
      const response = await axios.post(
        `${ZARINPAL_CONFIG.baseURL}request.json`,
        {
          merchant_id: ZARINPAL_CONFIG.merchantId,
          amount: packageItem.price,
          callback_url: ZARINPAL_CONFIG.callbackURL,
          description: `خرید ${packageItem.description} - ${user.teamName || user.email}`,
          metadata: {
            mobile: mobile || undefined,
            email: email || user.email || undefined
          }
        },
        { timeout: 15000 }
      );

      const authority = response.data?.data?.authority;
      if (!authority) {
        const gatewayMessage = response.data?.errors?.message || response.data?.data?.message;
        throw new Error(gatewayMessage || 'درگاه پرداخت شناسه پرداخت برنگرداند');
      }

      transaction.authority = authority;
      await transaction.save();

      return {
        paymentURL: `${ZARINPAL_CONFIG.startPayURL}${authority}`,
        authority,
        transactionId: transaction._id
      };
    } catch (error) {
      transaction.status = 'failed';
      await transaction.save();
      throw new Error(error.response?.data?.errors?.message || error.message || 'خطا در ایجاد درخواست پرداخت');
    }
  }

  static async verifyPayment(authority, status) {
    if (!authority || typeof authority !== 'string') {
      throw new Error('شناسه پرداخت نامعتبر است');
    }

    const transaction = await Transaction.findOne({ authority });
    if (!transaction) throw new Error('تراکنش یافت نشد');

    if (transaction.creditedAt || transaction.status === 'verified') {
      return {
        success: true,
        refId: transaction.refId,
        amount: transaction.amount,
        package: transaction.package,
        alreadyProcessed: true
      };
    }

    if (status !== 'OK') {
      await Transaction.updateOne(
        { _id: transaction._id, status: 'pending', creditedAt: null },
        { $set: { status: 'failed' } }
      );
      throw new Error('پرداخت توسط کاربر لغو شد');
    }

    const response = await axios.post(
      `${ZARINPAL_CONFIG.baseURL}verify.json`,
      {
        merchant_id: ZARINPAL_CONFIG.merchantId,
        authority,
        amount: transaction.amount
      },
      { timeout: 15000 }
    );

    const gatewayData = response.data?.data;
    if (![100, 101].includes(gatewayData?.code)) {
      await Transaction.updateOne(
        { _id: transaction._id, status: 'pending', creditedAt: null },
        { $set: { status: 'failed', zarinpalData: response.data || {} } }
      );
      throw new Error(response.data?.errors?.message || 'پرداخت توسط درگاه تأیید نشد');
    }

    const session = await mongoose.startSession();
    let result;
    try {
      await session.withTransaction(async () => {
        const claimed = await Transaction.findOneAndUpdate(
          { _id: transaction._id, status: 'pending', creditedAt: null },
          {
            $set: {
              status: 'verified',
              refId: String(gatewayData.ref_id || ''),
              zarinpalData: response.data,
              creditedAt: new Date()
            }
          },
          { new: true, session }
        );

        if (!claimed) {
          const latest = await Transaction.findById(transaction._id).session(session);
          if (latest?.creditedAt || latest?.status === 'verified') {
            result = {
              success: true,
              refId: latest.refId,
              amount: latest.amount,
              package: latest.package,
              alreadyProcessed: true
            };
            return;
          }
          throw new Error('وضعیت تراکنش تغییر کرده است؛ دوباره وضعیت را بررسی کنید');
        }

        const increments = {};
        if (claimed.package?.coins) increments.coins = claimed.package.coins;
        if (claimed.package?.banknotes) increments.banknotes = claimed.package.banknotes;

        const update = await User.updateOne(
          { _id: claimed.user },
          { $inc: increments },
          { session }
        );
        if (update.matchedCount !== 1) throw new Error('حساب کاربر برای واریز پیدا نشد');

        result = {
          success: true,
          refId: claimed.refId,
          amount: claimed.amount,
          package: claimed.package,
          alreadyProcessed: false
        };
      });
    } finally {
      await session.endSession();
    }

    return result;
  }

  static async getUserTransactions(userId, limit = 10) {
    const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 10, 1), 50);
    return Transaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .select('amount package status refId createdAt creditedAt');
  }

  static async getTransactionStatus(transactionId, userId) {
    if (!mongoose.isValidObjectId(transactionId)) return null;
    return Transaction.findOne({ _id: transactionId, user: userId })
      .select('amount package status refId createdAt creditedAt');
  }
}

module.exports = PaymentService;
