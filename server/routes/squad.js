const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');
const Player = require('../models/Player');
const Coach = require('../models/Coach');
const CoinService = require('../services/CoinService');

// قدرت پایه تیم با میانگین Overall بازیکنان محاسبه می‌شود.
function calculateTeamPower(user) {
  const players = user.players || [];
  if (!players.length) return 0;
  const total = players.reduce((sum, player) => sum + (Number(player.overall) || 0), 0);
  return Math.round(total / players.length);
}

// محاسبه Overall جدید بر اساس skills
function calculateOverall(player) {
  const s = player.skills || {};
  const values = [s.speed, s.shot, s.pass, s.stamina, s.defense, s.dribble, s.physical]
    .filter(v => typeof v === 'number');
  if (values.length === 0) return player.overall || 50;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

// خرید بازیکن
router.post('/buy-player', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { playerId, paymentType } = req.body || {};
    if (!['coins', 'banknotes'].includes(paymentType)) {
      return res.status(400).json({ success: false, message: 'نوع پرداخت نامعتبر است' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const shopPlayer = await Player.findById(playerId);
    if (!shopPlayer) return res.status(404).json({ success: false, message: 'بازیکن یافت نشد' });

    const cost = Number(paymentType === 'coins' ? shopPlayer.priceCoin : shopPlayer.priceCash);
    if (!Number.isFinite(cost) || cost <= 0) {
      return res.status(400).json({ success: false, message: 'این بازیکن با این نوع اعتبار قابل خرید نیست' });
    }

    if ((user.players || []).some((player) => player.shopPlayerId?.toString() === shopPlayer._id.toString())) {
      return res.status(409).json({ success: false, message: 'این بازیکن قبلاً در تیم شما حضور دارد' });
    }

    const rawSkills = shopPlayer.skills || {};
    const skillKeys = ['speed', 'shot', 'pass', 'stamina', 'defense', 'dribble', 'physical'];
    const skills = {
      speed: Number(rawSkills.speed) || 50,
      shot: Number(rawSkills.shot) || 50,
      pass: Number(rawSkills.pass) || 50,
      stamina: Number(rawSkills.stamina || rawSkills.power) || 50,
      defense: Number(rawSkills.defense) || 50,
      dribble: Number(rawSkills.dribble) || 50,
      physical: Number(rawSkills.physical || rawSkills.power) || 50
    };
    for (const key of skillKeys) {
      skills[key] = Math.min(99, Math.max(1, skills[key]));
    }
    const overallCalculated = Math.round(
      skillKeys.reduce((sum, key) => sum + skills[key], 0) / skillKeys.length
    );

    const rawPos = String(shopPlayer.position || '').toUpperCase();
    let normalizedPos = 'MF';
    if (rawPos === 'GK' || rawPos.includes('GOAL')) normalizedPos = 'GK';
    else if (['CB', 'LB', 'RB', 'FB', 'LWB', 'RWB', 'SW', 'WB', 'DR', 'DL'].includes(rawPos) || rawPos.startsWith('D')) normalizedPos = 'DF';
    else if (['ST', 'CF', 'FW', 'FWD', 'SS', 'TS'].includes(rawPos) || rawPos.startsWith('F')) normalizedPos = 'FW';

    const playerImage = shopPlayer.images?.length
      ? (shopPlayer.images[0].startsWith('http') || shopPlayer.images[0].startsWith('/uploads/')
          ? shopPlayer.images[0]
          : `/uploads/players/${shopPlayer.images[0]}`)
      : null;

    const newPlayer = {
      shopPlayerId: shopPlayer._id,
      name: shopPlayer.name,
      position: normalizedPos,
      image: playerImage,
      skills,
      age: 25,
      overall: overallCalculated,
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: cost,
        isBasePlayer: false
      }
    };

    const balanceField = paymentType === 'coins' ? 'coins' : 'banknotes';
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        [balanceField]: { $gte: cost },
        'players.shopPlayerId': { $ne: shopPlayer._id },
        $expr: { $lt: [{ $size: { $ifNull: ['$players', []] } }, 22] }
      },
      {
        $inc: { [balanceField]: -cost },
        $push: { players: newPlayer }
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      const latest = await User.findById(userId);
      if (!latest) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
      if ((latest.players || []).some((player) => player.shopPlayerId?.toString() === shopPlayer._id.toString())) {
        return res.status(409).json({ success: false, message: 'این بازیکن قبلاً در تیم شما حضور دارد' });
      }
      if ((latest.players || []).length >= 22) {
        return res.status(400).json({ success: false, message: 'تیم شما پُر است (حداکثر ۲۲ بازیکن)' });
      }
      if ((Number(latest[balanceField]) || 0) < cost) {
        return res.status(400).json({ success: false, message: paymentType === 'coins' ? 'سکه کافی ندارید' : 'اسکناس کافی ندارید' });
      }
      return res.status(409).json({ success: false, message: 'درخواست خرید هم‌زمان تغییر کرده؛ دوباره تلاش کنید' });
    }

    updatedUser.teamPower = calculateTeamPower(updatedUser);
    await updatedUser.save();

    const io = require('../app').io;
    if (io) {
      io.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
        coins: updatedUser.coins,
        banknotes: updatedUser.banknotes,
        playersCount: updatedUser.players.length,
        teamPower: updatedUser.teamPower,
        players: updatedUser.players
      });
    }

    return res.json({
      success: true,
      message: `بازیکن ${shopPlayer.name} خریداری شد`,
      player: updatedUser.players[updatedUser.players.length - 1],
      coins: updatedUser.coins,
      banknotes: updatedUser.banknotes,
      playersCount: updatedUser.players.length,
      teamPower: updatedUser.teamPower,
      players: updatedUser.players
    });
  } catch (error) {
    console.error('Error buying player:', error);
    return res.status(500).json({ success: false, message: 'خطا در خرید بازیکن' });
  }
});;

// خرید مربی
router.post('/buy-coach', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { coachId, paymentType } = req.body || {};
    if (!['coins', 'banknotes'].includes(paymentType)) {
      return res.status(400).json({ success: false, message: 'نوع پرداخت نامعتبر است' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const shopCoach = await Coach.findById(coachId);
    if (!shopCoach) return res.status(404).json({ success: false, message: 'مربی یافت نشد' });

    const cost = Number(paymentType === 'coins' ? shopCoach.priceCoin : shopCoach.priceCash);
    if (!Number.isFinite(cost) || cost <= 0) {
      return res.status(400).json({ success: false, message: 'این مربی با این نوع اعتبار قابل خرید نیست' });
    }
    if (user.coach?.shopCoachId?.toString() === shopCoach._id.toString()) {
      return res.status(409).json({ success: false, message: 'این مربی در حال حاضر مربی تیم شماست' });
    }

    const newCoach = {
      shopCoachId: shopCoach._id,
      name: shopCoach.name || 'مربی',
      quality: Math.min(5, Math.max(1, Number(shopCoach.quality) || 3)),
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: cost
      }
    };

    const balanceField = paymentType === 'coins' ? 'coins' : 'banknotes';
    const previousCoachId = user.coach?.shopCoachId || null;
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        [balanceField]: { $gte: cost },
        'coach.shopCoachId': previousCoachId
      },
      {
        $inc: { [balanceField]: -cost },
        $set: { coach: newCoach }
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      const latest = await User.findById(userId);
      if (!latest) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
      if ((Number(latest[balanceField]) || 0) < cost) {
        return res.status(400).json({ success: false, message: paymentType === 'coins' ? 'سکه کافی ندارید' : 'اسکناس کافی ندارید' });
      }
      if (latest.coach?.shopCoachId?.toString() === shopCoach._id.toString()) {
        return res.status(409).json({ success: false, message: 'این مربی در حال حاضر مربی تیم شماست' });
      }
      return res.status(409).json({ success: false, message: 'خرید مربی هم‌زمان تغییر کرده؛ دوباره تلاش کنید' });
    }

    updatedUser.teamPower = calculateTeamPower(updatedUser);
    await updatedUser.save();

    const io = require('../app').io;
    if (io) {
      io.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
        coins: updatedUser.coins,
        banknotes: updatedUser.banknotes,
        coach: updatedUser.coach,
        teamPower: updatedUser.teamPower
      });
    }

    return res.json({
      success: true,
      message: `مربی ${shopCoach.name} خریداری شد`,
      coach: updatedUser.coach,
      coins: updatedUser.coins,
      banknotes: updatedUser.banknotes,
      teamPower: updatedUser.teamPower
    });
  } catch (error) {
    console.error('Error buying coach:', error);
    return res.status(500).json({ success: false, message: 'خطا در خرید مربی' });
  }
});;

// بهبود تسهیلات
router.post('/upgrade-facility', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { facilityType } = req.body || {};
    const user = await CoinService.upgradeFacility(userId, facilityType);
    return res.json({
      success: true,
      newLevel: user.facilities[facilityType].level,
      newCoinBalance: user.coins,
      facility: user.facilities[facilityType]
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});;

// جمع‌آوری سکه‌های تولید شده
router.post('/collect-coins', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { facilityType } = req.body || {};
    const addedCoins = await CoinService.collectCoins(userId, facilityType);
    const user = await User.findById(userId).select('coins');
    return res.json({
      success: true,
      message: `${addedCoins} سکه جمع‌آوری شد!`,
      addedCoins,
      totalCoins: user?.coins || 0
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});;


// تمرین دادن بازیکنان - داینامیک با محدودیت‌های مربی
router.post('/train-players', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { playerIds, trainingType } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    // بررسی مربی
    if (!user.coach) {
      return res.status(400).json({ 
        success: false, 
        message: 'شما مربی ندارید! ابتدا یک مربی خریداری کنید.',
        hasCoach: false
      });
    }

    // بررسی تعداد بازیکن انتخاب شده
    if (!Array.isArray(playerIds) || playerIds.length === 0) {
      return res.status(400).json({ success: false, message: 'حداقل یک بازیکن انتخاب کنید' });
    }

    // بررسی محدودیت تعداد بازیکنان (حداکثر 10 بازیکن در هر تمرین)
    if (playerIds.length > 10) {
      return res.status(400).json({ success: false, message: 'حداکثر 10 بازیکن می‌توانند در یک تمرین شرکت کنند' });
    }

    const validSkills = ['speed', 'shot', 'pass', 'defense', 'dribble', 'physical', 'stamina'];
    if (!validSkills.includes(trainingType)) {
      return res.status(400).json({ success: false, message: 'نوع تمرین نامعتبر' });
    }

    // بررسی اینکه آیا بازیکنان انتخاب شده متعلق به این تیم هستند
    const teamPlayerIds = (user.players || []).map(p => p._id.toString());
    const invalidPlayerIds = playerIds.filter(id => !teamPlayerIds.includes(id.toString()));
    if (invalidPlayerIds.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'یک یا چند بازیکن انتخاب شده متعلق به تیم شما نیستند' 
      });
    }

    // بهبود skills بازیکنان بر اساس کیفیت مربی
    const coachQuality = user.coach.quality || 1;
    let updatedCount = 0;
    const updatedPlayers = [];

    for (const playerId of playerIds) {
      const player = user.players.id(playerId);
      if (player && player.skills) {
        const currentVal = player.skills[trainingType] || 50;
        // بهبود بر اساس کیفیت مربی: quality 1 = +1, quality 3 = +3, quality 5 = +5
        const improvement = Math.min(5, coachQuality);
        player.skills[trainingType] = Math.min(99, currentVal + improvement);
        
        // محاسبه مجدد overall
        player.overall = calculateOverall(player);
        updatedCount++;
        updatedPlayers.push({
          _id: player._id,
          name: player.name,
          position: player.position,
          overall: player.overall,
          skills: player.skills
        });
      }
    }

    await user.save();

    // محاسبه قدرت جدید تیم
    const newTeamPower = calculateTeamPower(user);

    const io = require('../app').io;
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        players: user.players,
        teamPower: newTeamPower,
        coach: user.coach
      });
    }

    res.json({
      success: true,
      message: `${updatedCount} بازیکن با موفقیت تمرین داده شدند`,
      updatedCount,
      trainingType,
      coachQuality,
      players: updatedPlayers,
      teamPower: newTeamPower,
      allPlayers: user.players
    });
  } catch (error) {
    console.error('Error training players:', error);
    res.status(500).json({ success: false, message: 'خطا در تمرین دادن' });
  }
});

// دریافت اطلاعات تمرین تیم (محدودیت‌ها و وضعیت)
router.get('/training-info', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const coach = user.coach || null;
    const players = user.players || [];
    const totalPlayers = players.length;

    // محاسبه اطلاعات تمرین
    const trainingInfo = {
      hasCoach: !!coach,
      coachQuality: coach ? coach.quality : 0,
      coachName: coach ? coach.name : '',
      totalPlayers,
      maxPlayersPerTraining: 10,
      availableSkills: ['speed', 'shot', 'pass', 'defense', 'dribble', 'physical', 'stamina']
    };

    // اطلاعات بازیکنان برای نمایش در لیست تمرین
    const playerList = players.map(p => ({
      _id: p._id,
      name: p.name,
      position: p.position,
      overall: p.overall,
      skills: p.skills,
      age: p.age,
      image: p.image || null
    }));

    res.json({
      success: true,
      trainingInfo,
      players: playerList
    });
  } catch (error) {
    console.error('Error getting training info:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت اطلاعات تمرین' });
  }
});

// دریافت تیم جاری (بازیکنان + مربی)
router.get('/my-squad', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    res.json({
      success: true,
      squad: {
        teamName: user.teamName,
        teamPower: user.teamPower,
        coach: user.coach || null,
        players: user.players || []
      }
    });
  } catch (error) {
    console.error('Error getting my-squad:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت تیم' });
  }
});

module.exports = router;
