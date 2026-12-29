const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const authMiddleware = require('../Middleware/auth');
const Purchase = require('../models/purchase');
const User = require('../models/user');

const PACKAGE_CATALOG = {
  coins: {
    'برنزی': { amount: 1000000, price: 100000 },
    'نقره‌ای': { amount: 3000000, price: 250000 },
    'طلایی': { amount: 9000000, price: 690000 },
    'VIP': { amount: 27000000, price: 1900000 }
  },
  banknotes: {
    'برنزی': { amount: 100, price: 120000 },
    'نقره‌ای': { amount: 300, price: 290000 },
    'طلایی': { amount: 900, price: 790000 },
    'VIP': { amount: 2700, price: 2100000 }
  }
};

router.post('/request', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { packageType, packageName, amount, price } = req.body || {};
    const packageItem = PACKAGE_CATALOG[packageType]?.[packageName];

    if (!packageItem || Number(amount) !== packageItem.amount || Number(price) !== packageItem.price) {
      return res.status(400).json({ success: false, message: 'بسته انتخاب‌شده معتبر نیست' });
    }

    const pendingCount = await Purchase.countDocuments({
      userId,
      status: { $in: ['pending', 'approving'] }
    });
    if (pendingCount >= 3) {
      return res.status(429).json({ success: false, message: 'حداکثر ۳ درخواست پرداخت در انتظار بررسی دارید' });
    }

    const purchase = await Purchase.create({
      userId,
      packageType,
      packageName,
      amount: packageItem.amount,
      price: packageItem.price,
      status: 'pending'
    });

    return res.status(201).json({
      success: true,
      message: 'درخواست ثبت شد',
      purchaseId: purchase._id
    });
  } catch (error) {
    console.error('Create purchase request error:', error);
    return res.status(500).json({ success: false, message: 'خطا در ثبت درخواست' });
  }
});

router.get('/requests', authMiddleware(['admin']), async (req, res) => {
  try {
    const purchases = await Purchase.find({ status: { $in: ['pending', 'approving'] } })
      .populate('userId', 'username email')
      .sort({ createdAt: 1 });
    return res.json({ success: true, purchases });
  } catch (error) {
    console.error('Get purchase requests error:', error);
    return res.status(500).json({ success: false, message: 'خطا در دریافت درخواست‌ها' });
  }
});

router.put('/requests/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'وضعیت درخواست معتبر نیست' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'شناسه درخواست معتبر نیست' });
    }

    let purchase = await Purchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ success: false, message: 'درخواست یافت نشد' });

    if (purchase.status === 'approved') {
      return res.json({ success: true, alreadyProcessed: true, message: 'این درخواست قبلاً تأیید شده است' });
    }
    if (purchase.status === 'rejected') {
      return res.status(409).json({ success: false, message: 'این درخواست قبلاً رد شده است' });
    }

    if (status === 'rejected') {
      const rejected = await Purchase.findOneAndUpdate(
        { _id: purchase._id, status: 'pending' },
        { $set: { status: 'rejected' } },
        { new: true }
      );
      if (!rejected) return res.status(409).json({ success: false, message: 'وضعیت درخواست هم‌زمان تغییر کرده است' });
      return res.json({ success: true, message: 'درخواست رد شد' });
    }

    if (!['pending', 'approving'].includes(purchase.status)) {
      return res.status(409).json({ success: false, message: 'وضعیت درخواست قابل تأیید نیست' });
    }

    if (purchase.status === 'pending') {
      purchase = await Purchase.findOneAndUpdate(
        { _id: purchase._id, status: 'pending' },
        { $set: { status: 'approving' } },
        { new: true }
      );
      if (!purchase) {
        const latest = await Purchase.findById(req.params.id);
        if (latest?.status === 'approved') {
          return res.json({ success: true, alreadyProcessed: true, message: 'این درخواست قبلاً تأیید شده است' });
        }
        if (!latest || latest.status !== 'approving') {
          return res.status(409).json({ success: false, message: 'وضعیت درخواست هم‌زمان تغییر کرده است' });
        }
        purchase = latest;
      }
    }

    const user = await User.findById(purchase.userId).select('_id');
    if (!user) return res.status(404).json({ success: false, message: 'حساب کاربر درخواست‌کننده یافت نشد' });

    const currencyField = purchase.packageType === 'coins' ? 'coins' : 'banknotes';
    const purchaseId = purchase._id;
    const creditUpdate = await User.updateOne(
      { _id: purchase.userId },
      [
        {
          $set: {
            [currencyField]: {
              $add: [
                { $ifNull: [`$${currencyField}`, 0] },
                {
                  $cond: [
                    { $in: [purchaseId, { $ifNull: ['$processedPurchaseIds', []] }] },
                    0,
                    Number(purchase.amount) || 0
                  ]
                }
              ]
            },
            processedPurchaseIds: {
              $setUnion: [
                { $ifNull: ['$processedPurchaseIds', []] },
                [purchaseId]
              ]
            }
          }
        }
      ]
    );
    if (creditUpdate.matchedCount !== 1) {
      return res.status(404).json({ success: false, message: 'حساب کاربر درخواست‌کننده یافت نشد' });
    }

    await Purchase.updateOne(
      { _id: purchaseId, status: 'approving' },
      { $set: { status: 'approved' } }
    );

    const updatedUser = await User.findById(purchase.userId).select('coins banknotes');
    const io = require('../app').io;
    if (io) {
      io.to(`user:${purchase.userId.toString()}`).emit('user:update', {
        coins: updatedUser?.coins || 0,
        banknotes: updatedUser?.banknotes || 0
      });
    }

    return res.json({ success: true, message: 'درخواست تأیید شد و اعتبار به حساب واریز شد' });
  } catch (error) {
    console.error('Approve purchase request error:', error);
    return res.status(500).json({ success: false, message: 'خطا در پردازش درخواست' });
  }
});

module.exports = router;
