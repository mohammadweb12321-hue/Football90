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
          amount: packageItem.price * 10,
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
      if (response.data?.data?.code !== 100 || !authority) {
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
    if (transaction.package?.type === 'offer') {
      throw new Error('پرداخت آفر ویژه باید از مسیر تأیید آفر انجام شود');
    }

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
        amount: transaction.amount * 10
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

    const transactionId = transaction._id;
    const claim = await Transaction.findOneAndUpdate(
      {
        _id: transactionId,
        status: { $in: ['pending', 'verifying'] },
        creditedAt: null
      },
      {
        $set: {
          status: 'verifying',
          refId: String(gatewayData.ref_id || ''),
          zarinpalData: response.data
        }
      },
      { new: true }
    );

    if (!claim) {
      const latest = await Transaction.findById(transactionId);
      if (latest?.creditedAt || latest?.status === 'verified') {
        return {
          success: true,
          refId: latest.refId,
          amount: latest.amount,
          package: latest.package,
          alreadyProcessed: true
        };
      }
      throw new Error('وضعیت تراکنش قابل تأیید نیست؛ با پشتیبانی تماس بگیرید');
    }

    const coins = Number(claim.package?.coins) || 0;
    const banknotes = Number(claim.package?.banknotes) || 0;
    const creditedUser = await User.updateOne(
      { _id: claim.user },
      [
        {
          $set: {
            coins: {
              $add: [
                { $ifNull: ['$coins', 0] },
                {
                  $cond: [
                    { $in: [transactionId, { $ifNull: ['$creditedPaymentTransactions', []] }] },
                    0,
                    coins
                  ]
                }
              ]
            },
            banknotes: {
              $add: [
                { $ifNull: ['$banknotes', 0] },
                {
                  $cond: [
                    { $in: [transactionId, { $ifNull: ['$creditedPaymentTransactions', []] }] },
                    0,
                    banknotes
                  ]
                }
              ]
            },
            creditedPaymentTransactions: {
              $setUnion: [
                { $ifNull: ['$creditedPaymentTransactions', []] },
                [transactionId]
              ]
            }
          }
        }
      ]
    );

    if (creditedUser.matchedCount !== 1) {
      throw new Error('حساب کاربر برای واریز پیدا نشد');
    }

    await Transaction.updateOne(
      { _id: transactionId, creditedAt: null },
      {
        $set: {
          status: 'verified',
          creditedAt: new Date(),
          refId: String(gatewayData.ref_id || ''),
          zarinpalData: response.data
        }
      }
    );

    return {
      success: true,
      refId: String(gatewayData.ref_id || ''),
      amount: claim.amount,
      package: claim.package,
      alreadyProcessed: false
    };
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
