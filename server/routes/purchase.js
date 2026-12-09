const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const Purchase = require('../models/purchase');
const User = require('../models/user');

router.post('/request', authMiddleware(), async (req, res) => {
  const userId = req.user.id || req.user._id;
  const { packageType, packageName, amount, price } = req.body;

  try {
    const purchase = new Purchase({
      userId,
      packageType,
      packageName,
      amount,
      price,
      status: 'pending',
    });
    await purchase.save();
    res.json({ success: true, message: 'درخواست ثبت شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

router.get('/requests', authMiddleware(['admin']), async (req, res) => {
  try {
    console.log('GET /requests - auth user:', req.user && { id: req.user.id || req.user._id, role: req.user.role });
    const purchases = await Purchase.find({ status: 'pending' }).populate('userId', 'username email');
    res.json({ success: true, purchases });
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

router.put('/requests/:id', authMiddleware(['admin']), async (req, res) => {
  const { status } = req.body;

  try {
    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ success: false, message: 'یافت نشد' });

    purchase.status = status;
    await purchase.save();

    if (status === 'approved') {
      const user = await User.findById(purchase.userId);
      if (user) {
        if (purchase.packageType === 'coins') {
          user.coins = (user.coins || 0) + (purchase.amount || 0);
        } else if (purchase.packageType === 'banknotes') {
          user.banknotes = (user.banknotes || 0) + (purchase.amount || 0);
        }
        await user.save();
        const io = require('../app').io;
        if (io) {
          io.to(`user:${user._id.toString()}`).emit('user:update', {
            coins: user.coins,
            banknotes: user.banknotes
          });
        }
      }
    }

    res.json({ success: true, message: `درخواست ${status} شد` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

module.exports = router;