const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');
const Player = require('../models/Player');
const Coach = require('../models/Coach');

// Helper: محاسبه قدرت تیم
function calculateTeamPower(user) {
  let power = 0;

  // قدرت بازیکنان: میانگین Overall بازیکنان × تعداد بازیکنان
  if (user.players && user.players.length > 0) {
    const totalOverall = user.players.reduce((sum, p) => sum + (p.overall || 50), 0);
    const avgOverall = totalOverall / user.players.length;
    power += avgOverall * user.players.length;
  }

  // قدرت مربی: کیفیت مربی × 20
  if (user.coach) {
    power += (user.coach.quality || 1) * 20;
  }

  // بونوس تسهیلات
  if (user.facilities) {
    if (user.facilities.stadium?.level) {
      power += user.facilities.stadium.level * 5;
    }
    if (user.facilities.sponsor?.level) {
      power += user.facilities.sponsor.level * 3;
    }
    if (user.facilities.tvRights?.level) {
      power += user.facilities.tvRights.level * 2;
    }
    if (user.facilities.youthCamp?.level) {
      power += user.facilities.youthCamp.level * 3;
    }
  }

  return Math.round(power);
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
    const { playerId, paymentType } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const shopPlayer = await Player.findById(playerId);
    if (!shopPlayer) return res.status(404).json({ success: false, message: 'بازیکن یافت نشد' });

    const teamPlayerCount = (user.players || []).length;
    if (teamPlayerCount >= 20) {
      return res.status(400).json({ success: false, message: 'تیم شما پُر است (حداکثر 20 بازیکن)' });
    }

    let cost;
    if (paymentType === 'coins') {
      cost = shopPlayer.priceCoin;
      if (!cost) return res.status(400).json({ success: false, message: 'این بازیکن با سکه فروخته نمی‌شود' });
      if ((user.coins || 0) < cost) return res.status(400).json({ success: false, message: 'سکه کافی ندارید' });
      user.coins -= cost;
    } else if (paymentType === 'banknotes') {
      cost = shopPlayer.priceCash;
      if (!cost) return res.status(400).json({ success: false, message: 'این بازیکن با اسکناس فروخته نمی‌شود' });
      if ((user.banknotes || 0) < cost) return res.status(400).json({ success: false, message: 'اسکناس کافی ندارید' });
      user.banknotes -= cost;
    } else {
      return res.status(400).json({ success: false, message: 'نوع پرداخت نامعتبر' });
    }

    const skillValues = Object.values(shopPlayer.skills || {});
    const sumSkills = skillValues.length ? skillValues.reduce((a, b) => a + b, 0) : 0;
    const overallCalculated = Math.round(sumSkills / Math.max(1, skillValues.length));

    const rawPos = (shopPlayer.position || '').toString().toUpperCase();
    let normalizedPos = 'MF';
    if (rawPos === 'GK' || rawPos === 'GOALKEEPER') normalizedPos = 'GK';
    else if (['CB', 'LB', 'RB', 'FB', 'LWB', 'RWB', 'SW', 'WB'].includes(rawPos) || rawPos.startsWith('D')) normalizedPos = 'DF';
    else if (['ST', 'CF', 'FW', 'FWD', 'SS', 'TS'].includes(rawPos) || rawPos.startsWith('F')) normalizedPos = 'FW';
    else if (['CM', 'CDM', 'CAM', 'AM', 'DM', 'RM', 'LM', 'MM'].includes(rawPos) || rawPos.startsWith('M')) normalizedPos = 'MF';

    const playerImage = shopPlayer.images && shopPlayer.images.length > 0 
      ? (shopPlayer.images[0].startsWith('http') || shopPlayer.images[0].startsWith('/uploads/')
          ? shopPlayer.images[0]
          : `/uploads/players/${shopPlayer.images[0]}`)
      : null;

    const newPlayer = {
      name: shopPlayer.name,
      position: normalizedPos,
      image: playerImage,
      skills: shopPlayer.skills || {},
      age: 25,
      overall: overallCalculated || 50,
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: cost
      }
    };

    user.players.push(newPlayer);
    user.teamPower = calculateTeamPower(user);
    await user.save();

    const io = require('../app').io;
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: user.coins,
        banknotes: user.banknotes,
        playersCount: user.players.length,
        teamPower: user.teamPower,
        players: user.players
      });
    }

    res.json({
      success: true,
      message: `بازیکن ${shopPlayer.name} خریداری شد`,
      player: newPlayer,
      coins: user.coins,
      banknotes: user.banknotes,
      playersCount: user.players.length,
      teamPower: user.teamPower,
      players: user.players
    });
  } catch (error) {
    console.error('Error buying player:', error);
    res.status(500).json({ success: false, message: 'خطا در خرید بازیکن' });
  }
});

// خرید مربی
router.post('/buy-coach', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { coachId, paymentType } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const shopCoach = await Coach.findById(coachId);
    if (!shopCoach) return res.status(404).json({ success: false, message: 'مربی یافت نشد' });

    let cost;
    if (paymentType === 'coins') {
      cost = shopCoach.priceCoin;
      if (!cost) return res.status(400).json({ success: false, message: 'این مربی با سکه فروخته نمی‌شود' });
      if ((user.coins || 0) < cost) return res.status(400).json({ success: false, message: 'سکه کافی ندارید' });
      user.coins -= cost;
    } else if (paymentType === 'banknotes') {
      cost = shopCoach.priceCash;
      if (!cost) return res.status(400).json({ success: false, message: 'این مربی با اسکناس فروخته نمی‌شود' });
      if ((user.banknotes || 0) < cost) return res.status(400).json({ success: false, message: 'اسکناس کافی ندارید' });
      user.banknotes -= cost;
    } else {
      return res.status(400).json({ success: false, message: 'نوع پرداخت نامعتبر' });
    }

    const newCoach = {
      name: shopCoach.name || 'مربی',
      quality: shopCoach.quality || 3,
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: cost
      }
    };

    user.coach = newCoach;
    user.teamPower = calculateTeamPower(user);
    await user.save();

    const io = require('../app').io;
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: user.coins,
        banknotes: user.banknotes,
        coach: newCoach,
        teamPower: user.teamPower
      });
    }

    res.json({
      success: true,
      message: `مربی ${shopCoach.name} خریداری شد`,
      coach: newCoach,
      coins: user.coins,
      banknotes: user.banknotes,
      teamPower: user.teamPower
    });
  } catch (error) {
    console.error('Error buying coach:', error);
    res.status(500).json({ success: false, message: 'خطا در خرید مربی' });
  }
});

// بهبود تسهیلات
router.post('/upgrade-facility', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { facilityType } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    if (!user.facilities[facilityType]) {
      return res.status(400).json({ success: false, message: 'تسهیل نامعتبر' });
    }

    const facility = user.facilities[facilityType];
    const currentLevel = facility.level || 1;
    const upgradeCost = currentLevel * 100;

    if ((user.coins || 0) < upgradeCost) {
      return res.status(400).json({
        success: false,
        message: `سکه کافی ندارید (نیاز: ${upgradeCost}، موجود: ${user.coins})`
      });
    }

    user.coins -= upgradeCost;
    facility.level = currentLevel + 1;
    facility.lastCollection = new Date();
    user.teamPower = calculateTeamPower(user);

    await user.save();

    const io = require('../app').io;
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: user.coins,
        facilities: user.facilities,
        teamPower: user.teamPower
      });
    }

    res.json({
      success: true,
      message: `تسهیل ${facilityType} به سطح ${facility.level} بهبود یافت`,
      facility: facility,
      coins: user.coins,
      teamPower: user.teamPower
    });
  } catch (error) {
    console.error('Error upgrading facility:', error);
    res.status(500).json({ success: false, message: 'خطا در بهبود تسهیل' });
  }
});

// جمع‌آوری سکه‌های تولید شده
router.post('/collect-coins', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { facilityType } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    if (!user.facilities[facilityType]) {
      return res.status(400).json({ success: false, message: 'تسهیل نامعتبر' });
    }

    const facility = user.facilities[facilityType];
    const currentCoins = facility.currentCoins || 0;

    if (currentCoins <= 0) {
      return res.status(400).json({ success: false, message: 'سکه‌ای برای جمع‌آوری وجود ندارد' });
    }

    user.coins += currentCoins;
    facility.currentCoins = 0;
    await user.save();

    res.json({
      success: true,
      message: `${currentCoins} سکه جمع‌آوری شد!`,
      addedCoins: currentCoins,
      totalCoins: user.coins
    });
  } catch (error) {
    console.error('Error collecting coins:', error);
    res.status(500).json({ success: false, message: 'خطا در جمع‌آوری سکه' });
  }
});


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
