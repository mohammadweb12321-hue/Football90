const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const Cup = require('../models/Cup');
const User = require('../models/user');
const CupMatchService = require('../services/CupMatchService');

// ایجاد جام حذفی (فقط ادمین)
router.post('/create', authMiddleware(['admin']), async (req, res) => {
  try {
    const { name, season, entryFeeBanknotes, entryFeeCoins, rewardBanknotes, rewardCoins, maxTeams } = req.body;

    const cup = new Cup({
      name: name || 'جام حذفی',
      season: season || '1405-1404',
      entryFeeBanknotes: entryFeeBanknotes || 0,
      entryFeeCoins: entryFeeCoins || 0,
      rewardBanknotes: rewardBanknotes || 1000,
      rewardCoins: rewardCoins || 5000,
      maxTeams: Math.min(Math.max(Number(maxTeams) || 16, 16), 16),
      status: 'registration'
    });

    await cup.save();

    res.json({ success: true, message: 'جام حذفی ایجاد شد', cup: { _id: cup._id, name: cup.name, status: cup.status, registered: cup.registered.length, maxTeams: cup.maxTeams } });
  } catch (error) {
    console.error('Error creating cup:', error);
    res.status(500).json({ success: false, message: 'خطا در ایجاد جام' });
  }
});

// دریافت تمام جام‌ها
router.get('/', async (req, res) => {
  try {
    const cups = await Cup.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, cups: cups.map(c => ({ _id: c._id, name: c.name, season: c.season, status: c.status, registered: c.registered.length, maxTeams: c.maxTeams, minTeamsToStart: c.minTeamsToStart })) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

// دریافت فعال‌ترین جام
router.get('/active', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    let cup = await Cup.findOne({ status: { $in: ['registration', 'in_progress'] } }).lean();
    
    if (!cup) {
      cup = await Cup.findOne().sort({ createdAt: -1 }).lean();
    }

    if (!cup) {
      return res.json({ success: true, cup: null });
    }

    const user = await User.findById(userId).lean();
    const isRegistered = (cup.registered || []).some((id) => id.toString() === userId.toString());
    const isAdmin = user?.role === 'admin';

    res.json({
      success: true,
      cup: {
        ...cup,
        isRegistered,
        isAdmin,
        canRegister: cup.status === 'registration' && !isRegistered && (cup.registered || []).length < cup.maxTeams
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

// دریافت جزئیات جام
router.get('/:id', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const cup = await Cup.findById(req.params.id).lean();
    
    if (!cup) {
      return res.status(404).json({ success: false, message: 'جام یافت نشد' });
    }

    const user = await User.findById(userId).lean();
    const isRegistered = (cup.registered || []).some((id) => id.toString() === userId.toString());
    const isAdmin = user?.role === 'admin';

    res.json({
      success: true,
      cup: { ...cup, isRegistered, isAdmin, canRegister: cup.status === 'registration' && !isRegistered && (cup.registered || []).length < cup.maxTeams }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

// ثبت‌نام در جام
router.post('/:id/register', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const cup = await Cup.findById(req.params.id);
    
    if (!cup) {
      return res.status(404).json({ success: false, message: 'جام یافت نشد' });
    }

    if (cup.status !== 'registration') {
      return res.status(400).json({ success: false, message: 'ثبت‌نام بسته شده' });
    }

    if ((cup.registered || []).some((id) => id.toString() === userId.toString())) {
      return res.status(400).json({ success: false, message: 'شما قبلاً ثبت‌نام کرده‌اید' });
    }

    if (cup.isFull()) {
      return res.status(400).json({ success: false, message: 'جام پر شده' });
    }

    const user = await User.findById(userId);
    if (!user || !user.teamName) {
      return res.status(400).json({ success: false, message: 'نیاز به نام تیم دارید' });
    }

    if (cup.entryFeeBanknotes > 0 && user.banknotes < cup.entryFeeBanknotes) {
      return res.status(400).json({ success: false, message: 'بانکنافت کافی نیست' });
    }

    if (cup.entryFeeCoins > 0 && user.coins < cup.entryFeeCoins) {
      return res.status(400).json({ success: false, message: 'سکه کافی نیست' });
    }

    user.banknotes -= cup.entryFeeBanknotes;
    user.coins -= cup.entryFeeCoins;
    await user.save();

    cup.registered.push(userId);

    if (cup.canStart()) {
      cup.status = 'in_progress';
      cup.startedAt = new Date();
      await cup.generateBracket();
      await cup.save();
      await CupMatchService.scheduleRound(cup._id, 'round16');
    } else {
      await cup.save();
    }

    res.json({ success: true, message: 'ثبت‌نام موفق', cup: { _id: cup._id, status: cup.status, registered: cup.registered.length } });
  } catch (error) {
    console.error('Error registering:', error);
    res.status(500).json({ success: false, message: 'خطا در ثبت‌نام' });
  }
});

// شروع جام (ادمین)
router.post('/:id/start', authMiddleware(['admin']), async (req, res) => {
  try {
    const cup = await Cup.findById(req.params.id);
    if (!cup) {
      return res.status(404).json({ success: false, message: 'جام یافت نشد' });
    }

    if (!cup.canStart()) {
      return res.status(400).json({ success: false, message: `حداقل ${cup.minTeamsToStart} تیم لازم است` });
    }

    cup.status = 'in_progress';
    cup.startedAt = new Date();
    await cup.generateBracket();
    await cup.save();
    await CupMatchService.scheduleRound(cup._id, 'round16');

    res.json({ success: true, message: 'جام شروع شد', cup: { _id: cup._id, status: cup.status, bracket: cup.bracket } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

// دریافت bracket
router.get('/:id/bracket', authMiddleware(), async (req, res) => {
  try {
    const cup = await Cup.findById(req.params.id).lean();
    if (!cup) {
      return res.status(404).json({ success: false, message: 'جام یافت نشد' });
    }
    res.json({ success: true, bracket: cup.bracket, status: cup.status, teams: cup.registered });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

// ثبت نتیجه بازی
router.post('/match/:round/:index/result', authMiddleware(['admin']), async (req, res) => {
  try {
    const { round, index } = req.params;
    const team1Score = Number(req.body?.team1Score);
    const team2Score = Number(req.body?.team2Score);
    const matchIndex = Number.parseInt(index, 10);
    const allowedRounds = ['round16', 'quarterfinal', 'semifinal', 'final', 'thirdplace'];
    if (!allowedRounds.includes(round) || !Number.isInteger(matchIndex) || matchIndex < 0 ||
        !Number.isInteger(team1Score) || team1Score < 0 || !Number.isInteger(team2Score) || team2Score < 0) {
      return res.status(400).json({ success: false, message: 'نتیجه یا مرحله بازی نامعتبر است' });
    }

    const cup = await Cup.findOne({ status: 'in_progress' }).sort({ startedAt: -1 });
    if (!cup || !cup.bracket?.[round]) {
      return res.status(404).json({ success: false, message: 'بازی یافت نشد' });
    }

    const roundMatches = Array.isArray(cup.bracket[round]) ? cup.bracket[round] : [cup.bracket[round]];
    const match = roundMatches[matchIndex];
    if (!match || !match.team1 || !match.team2 || match.status === 'finished') {
      return res.status(404).json({ success: false, message: 'بازی قابل ثبت نتیجه نیست' });
    }
    match.team1Score = team1Score;
    match.team2Score = team2Score;

    if (team1Score > team2Score) match.winner = match.team1;
    else if (team2Score > team1Score) match.winner = match.team2;
    else match.winner = match.team1;

    match.status = 'finished';

    if (round !== 'final' && round !== 'thirdplace') {
      await cup.updateNextRound(round, matchIndex);
    }

    if (round === 'final') {
      cup.winner = match.winner;
      cup.runnerUp = match.winner?.toString() === match.team1?.toString() ? match.team2 : match.team1;
      cup.status = 'finished';
      cup.finishedAt = new Date();
      await cup.save();
    }

    res.json({ success: true, message: 'نتیجه ثبت شد' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطا' });
  }
});

module.exports = router;
