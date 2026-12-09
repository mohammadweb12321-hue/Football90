const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');
const DailyRewardService = require('../services/DailyRewardService');

// وضعیت جوایز روزانه (چرخه ۱۰ روزه)
router.get('/daily', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('dailyReward banknotes');
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }
    res.json({ success: true, ...DailyRewardService.computeState(user) });
  } catch (error) {
    console.error('Error getting daily rewards:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت جوایز روزانه' });
  }
});

// دریافت جایزه امروز (یک بار در روز)
router.post('/daily/claim', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const state = await DailyRewardService.claim(userId);
    res.json({
      success: true,
      message: `جایزه روز ${state.claimedBanknotes} دریافت شد: ${state.claimedBanknotes} اسکناس`,
      ...state
    });
  } catch (error) {
    const isClientError = /امروز|یافت نشد/.test(error.message);
    res.status(isClientError ? 400 : 500).json({ success: false, message: error.message });
  }
});

module.exports = router;
