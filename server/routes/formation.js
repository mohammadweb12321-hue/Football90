const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');

// ذخیره ترکیب فعلی
router.post('/save', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { formation, players, gameStyle, specialRoles, gameStates } = req.body;

    if (!formation) {
      return res.status(400).json({ success: false, message: 'فرمیشن الزامی است' });
    }

    // تبدیل بازیکنان از آبجکت به آرایه
    const fieldPlayers = [];
    if (players) {
      Object.entries(players).forEach(([posId, player]) => {
        fieldPlayers.push({
          positionId: posId,
          playerId: player._id,
          playerData: {
            name: player.name,
            number: player.number,
            position: player.position,
            overall: player.overall,
            skills: player.skills
          }
        });
      });
    }

    // آپدیت کاربر
    await User.findByIdAndUpdate(userId, {
      'squad.formation': formation,
      'squad.fieldPlayers': fieldPlayers,
      'squad.gameStyle': gameStyle || {},
      'squad.specialRoles': specialRoles || {},
      'squad.gameStates': gameStates || {},
      'squad.lastUpdated': new Date()
    }, { upsert: true });

    res.json({
      success: true,
      message: 'ترکیب با موفقیت ذخیره شد',
      formation
    });
  } catch (error) {
    console.error('Error saving formation:', error);
    res.status(500).json({ success: false, message: 'خطا در ذخیره ترکیب' });
  }
});

// دریافت ترکیب فعلی
router.get('/current', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('squad teamName players').lean();

    if (!user || !user.squad) {
      return res.json({
        success: true,
        formation: '4-4-2',
        players: {},
        gameStyle: {},
        specialRoles: {},
        gameStates: {},
        fieldPlayers: [],
        benchPlayers: []
      });
    }

    // تبدیل fieldPlayers به آبجکت
    const playersObj = {};
    if (user.squad.fieldPlayers && Array.isArray(user.squad.fieldPlayers)) {
      user.squad.fieldPlayers.forEach(fp => {
        playersObj[fp.positionId] = fp.playerData || fp;
      });
    }

    // دریافت بازیکنان موجود
    const allPlayers = user.players || [];
    const fieldPlayerIds = new Set(Object.values(playersObj).map(p => p.playerId || p._id));
    const benchPlayers = allPlayers.filter(p => !fieldPlayerIds.includes(p._id || p._id));

    res.json({
      success: true,
      formation: user.squad.formation || '4-4-2',
      players: playersObj,
      gameStyle: user.squad.gameStyle || {},
      specialRoles: user.squad.specialRoles || {},
      gameStates: user.squad.gameStates || {},
      fieldPlayers: user.squad.fieldPlayers || [],
      benchPlayers: benchPlayers.slice(0, 7)
    });
  } catch (error) {
    console.error('Error getting current formation:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت ترکیب' });
  }
});

// دریافت ترکیب‌های ذخیره شده
router.get('/saved', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('squad.savedFormations').lean();

    res.json({
      success: true,
      formations: user?.squad?.savedFormations || []
    });
  } catch (error) {
    console.error('Error getting saved formations:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت ترکیب‌ها' });
  }
});

// حذف ترکیب ذخیره شده
router.delete('/:id', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    await User.findByIdAndUpdate(userId, {
      $pull: { 'squad.savedFormations': { _id: req.params.id } }
    });

    res.json({ success: true, message: 'ترکیب حذف شد' });
  } catch (error) {
    console.error('Error deleting formation:', error);
    res.status(500).json({ success: false, message: 'خطا در حذف ترکیب' });
  }
});

// اعمال ترکیب فعلی به بازی
router.post('/apply/current', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);

    if (!user || !user.squad) {
      return res.status(404).json({ success: false, message: 'ترکیبی یافت نشد' });
    }

    const fieldPlayers = user.squad.fieldPlayers || [];
    if (fieldPlayers.length < 11) {
      return res.status(400).json({
        success: false,
        message: `حداقل 11 بازیکن نیاز دارید. فعلی: ${fieldPlayers.length}`
      });
    }

    let totalPower = 0;
    fieldPlayers.forEach(fp => {
      totalPower += (fp.playerData?.overall || fp.overall || 50);
    });
    const teamPower = Math.round(totalPower / fieldPlayers.length);

    let tacticBonus = 0;
    const gameStyle = user.squad.gameStyle || {};
    if (gameStyle.possession) tacticBonus += 5;
    if (gameStyle.counter_attack) tacticBonus += 3;
    if (gameStyle.passing) tacticBonus += 4;
    if (gameStyle.dribbling) tacticBonus += 3;

    const captainId = user.squad.specialRoles?.captain;
    if (captainId) {
      const captain = fieldPlayers.find(fp =>
        (fp.playerData?._id || fp.playerData?.playerId || fp.playerId)?.toString() === captainId.toString()
      );
      if (captain) tacticBonus += 2;
    }

    user.teamPower = teamPower + tacticBonus;
    user.squad.applied = true;
    user.squad.appliedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'ترکیب اعمال شد',
      teamPower: teamPower + tacticBonus,
      basePower: teamPower,
      tacticBonus
    });
  } catch (error) {
    console.error('Error applying current formation:', error);
    res.status(500).json({ success: false, message: 'خطا در اعمال ترکیب' });
  }
});

// اعمال ترکیب به بازی (قبل از شروع بازی)
router.post('/apply/:formationId', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).lean();

    if (!user || !user.squad) {
      return res.status(404).json({ success: false, message: 'ترکیبی یافت نشد' });
    }

    // بررسی تعداد بازیکنان
    const fieldPlayers = user.squad.fieldPlayers || [];
    if (fieldPlayers.length < 11) {
      return res.status(400).json({ 
        success: false, 
        message: `حداقل 11 بازیکن نیاز دارید. فعلی: ${fieldPlayers.length}` 
      });
    }

    // محاسبه قدرت تیم بر اساس ترکیب
    let totalPower = 0;
    fieldPlayers.forEach(fp => {
      totalPower += (fp.playerData?.overall || fp.overall || 50);
    });
    const teamPower = Math.round(totalPower / fieldPlayers.length);

    // محاسبه بونوس تاکتیک
    let tacticBonus = 0;
    const gameStyle = user.squad.gameStyle || {};
    if (gameStyle.possession) tacticBonus += 5;
    if (gameStyle.counter_attack) tacticBonus += 3;
    if (gameStyle.passing) tacticBonus += 4;
    if (gameStyle.dribbling) tacticBonus += 3;

    // بونوس کاپیتان
    const captainId = user.squad.specialRoles?.captain;
    if (captainId) {
      const captain = fieldPlayers.find(fp => (fp.playerData?._id || fp.playerData?.playerId) === captainId);
      if (captain) tacticBonus += 2;
    }

    // آپدیت قدرت تیم
    await User.findByIdAndUpdate(userId, {
      'teamPower': teamPower + tacticBonus,
      'squad.applied': true,
      'squad.appliedAt': new Date()
    });

    res.json({
      success: true,
      message: 'ترکیب اعمال شد',
      teamPower: teamPower + tacticBonus,
      basePower: teamPower,
      tacticBonus
    });
  } catch (error) {
    console.error('Error applying formation:', error);
    res.status(500).json({ success: false, message: 'خطا در اعمال ترکیب' });
  }
});

// دریافت قدرت تیم فعلی
router.get('/team-power', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('teamPower squad').lean();

    const fieldPlayers = user?.squad?.fieldPlayers || [];
    let totalPower = 0;
    fieldPlayers.forEach(fp => {
      totalPower += (fp.playerData?.overall || fp.overall || 50);
    });
    const basePower = fieldPlayers.length > 0 ? Math.round(totalPower / fieldPlayers.length) : 0;

    let tacticBonus = 0;
    const gameStyle = user?.squad?.gameStyle || {};
    if (gameStyle.possession) tacticBonus += 5;
    if (gameStyle.counter_attack) tacticBonus += 3;
    if (gameStyle.passing) tacticBonus += 4;
    if (gameStyle.dribbling) tacticBonus += 3;

    res.json({
      success: true,
      teamPower: basePower + tacticBonus,
      basePower,
      tacticBonus,
      formation: user?.squad?.formation || '4-4-2',
      fieldPlayersCount: fieldPlayers.length
    });
  } catch (error) {
    console.error('Error getting team power:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت قدرت تیم' });
  }
});

// آپدیت بازیکنان حین بازی (تعویضات)
router.post('/substitute', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { playerIdOut, playerIdIn, positionId } = req.body;

    const user = await User.findById(userId).lean();
    if (!user || !user.squad) {
      return res.status(404).json({ success: false, message: 'ترکیبی یافت نشد' });
    }

    const fieldPlayers = user.squad.fieldPlayers || [];
    
    const outIndex = fieldPlayers.findIndex(fp => 
      (fp.playerData?._id || fp.playerData?.playerId) === playerIdOut
    );

    if (outIndex === -1) {
      return res.status(400).json({ success: false, message: 'بازیکن یافت نشد' });
    }

    const subsUsed = (user.squad.substitutionsUsed || 0) + 1;
    if (subsUsed > 5) {
      return res.status(400).json({ success: false, message: 'حداکثر 5 تعویض مجاز است' });
    }

    fieldPlayers[outIndex] = {
      positionId,
      playerId: playerIdIn,
      playerData: {
        name: 'بازیکن ورودی',
        number: 0,
        position: '',
        overall: 50
      }
    };

    await User.findByIdAndUpdate(userId, {
      'squad.fieldPlayers': fieldPlayers,
      'squad.substitutionsUsed': subsUsed
    });

    res.json({
      success: true,
      message: 'تعویض انجام شد',
      substitutionsUsed: subsUsed
    });
  } catch (error) {
    console.error('Error substituting player:', error);
    res.status(500).json({ success: false, message: 'خطا در تعویض' });
  }
});

module.exports = router;
