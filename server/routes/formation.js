const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');

const getUserId = (req) => req.user?.id || req.user?._id;
const toId = (value) => value == null ? '' : String(value);

function getValidFieldPlayers(user, players) {
  if (!players || typeof players !== 'object' || Array.isArray(players)) {
    return { error: 'فهرست بازیکنان ترکیب نامعتبر است' };
  }

  const entries = Object.entries(players);
  if (entries.length > 11) return { error: 'ترکیب نمی‌تواند بیش از ۱۱ بازیکن داشته باشد' };

  const roster = new Map((user.players || []).map((player) => [toId(player._id), player]));
  const usedIds = new Set();
  const fieldPlayers = [];

  for (const [positionId, selected] of entries) {
    const playerId = toId(selected?._id || selected?.playerId);
    if (!playerId || !roster.has(playerId)) {
      return { error: 'یکی از بازیکنان انتخاب‌شده متعلق به تیم شما نیست' };
    }
    if (usedIds.has(playerId)) return { error: 'یک بازیکن را نمی‌توان در چند پست قرار داد' };
    usedIds.add(playerId);

    const player = roster.get(playerId);
    fieldPlayers.push({
      positionId: String(positionId),
      playerId: player._id,
      playerData: {
        _id: player._id,
        name: player.name,
        number: player.number,
        position: player.position,
        overall: player.overall,
        skills: player.skills
      }
    });
  }

  return { fieldPlayers };
}

function validateStartingEleven(user) {
  const fieldPlayers = user.squad?.fieldPlayers || [];
  const ids = fieldPlayers.map((item) => toId(item.playerId));
  const rosterIds = new Set((user.players || []).map((player) => toId(player._id)));

  if (fieldPlayers.length !== 11 || new Set(ids).size !== 11 || ids.some((id) => !id || !rosterIds.has(id))) {
    return { valid: false, message: 'ترکیب باید شامل ۱۱ بازیکن متفاوت از بازیکنان تیم شما باشد' };
  }

  return { valid: true, fieldPlayers };
}

function calculateTeamPower(user) {
  const { fieldPlayers } = validateStartingEleven(user);
  const total = fieldPlayers.reduce((sum, item) => {
    const player = (user.players || []).find((entry) => toId(entry._id) === toId(item.playerId));
    return sum + Number(player?.overall || 0);
  }, 0);
  const basePower = Math.round(total / 11);
  const style = user.squad?.gameStyle || {};
  let tacticBonus = 0;
  if (style.possession) tacticBonus += 5;
  if (style.counter_attack) tacticBonus += 3;
  if (style.passing) tacticBonus += 4;
  if (style.dribbling) tacticBonus += 3;
  const captainValue = user.squad?.specialRoles?.captain;
  const captainId = toId(captainValue?._id || captainValue?.playerId || captainValue);
  if (captainId && fieldPlayers.some((item) => toId(item.playerId) === captainId)) {
    tacticBonus += 2;
  }
  return { basePower, tacticBonus, teamPower: basePower + tacticBonus };
}

// ذخیره ترکیب فعلی
router.post('/save', authMiddleware(), async (req, res) => {
  try {
    const userId = getUserId(req);
    const { formation, players = {}, gameStyle, specialRoles, gameStates } = req.body || {};
    if (typeof formation !== 'string' || !formation.trim()) {
      return res.status(400).json({ success: false, message: 'فرمیشن الزامی است' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const validated = getValidFieldPlayers(user, players);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });

    user.squad.formation = formation.trim();
    user.squad.fieldPlayers = validated.fieldPlayers;
    user.squad.gameStyle = gameStyle && typeof gameStyle === 'object' ? gameStyle : {};
    user.squad.specialRoles = specialRoles && typeof specialRoles === 'object' ? specialRoles : {};
    user.squad.gameStates = gameStates && typeof gameStates === 'object' ? gameStates : {};
    user.squad.applied = false;
    user.squad.lastUpdated = new Date();
    await user.save();

    return res.json({ success: true, message: 'ترکیب با موفقیت ذخیره شد', formation: user.squad.formation });
  } catch (error) {
    console.error('Error saving formation:', error);
    return res.status(500).json({ success: false, message: 'خطا در ذخیره ترکیب' });
  }
});

// دریافت ترکیب فعلی
router.get('/current', authMiddleware(), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req)).select('squad teamName players').lean();
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const squad = user.squad || {};
    const fieldPlayers = Array.isArray(squad.fieldPlayers) ? squad.fieldPlayers : [];
    const playersObj = {};
    fieldPlayers.forEach((item) => {
      if (item.positionId) {
        playersObj[item.positionId] = {
          ...(item.playerData || {}),
          _id: item.playerId || item.playerData?._id
        };
      }
    });

    const fieldIds = new Set(fieldPlayers.map((item) => toId(item.playerId)));
    const benchPlayers = (user.players || []).filter((player) => !fieldIds.has(toId(player._id)));

    return res.json({
      success: true,
      formation: squad.formation || '4-4-2',
      players: playersObj,
      gameStyle: squad.gameStyle || {},
      specialRoles: squad.specialRoles || {},
      gameStates: squad.gameStates || {},
      fieldPlayers,
      benchPlayers: benchPlayers.slice(0, 7)
    });
  } catch (error) {
    console.error('Error getting current formation:', error);
    return res.status(500).json({ success: false, message: 'خطا در دریافت ترکیب' });
  }
});

// دریافت ترکیب‌های ذخیره شده
router.get('/saved', authMiddleware(), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req)).select('squad.savedFormations').lean();
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    return res.json({ success: true, formations: user.squad?.savedFormations || [] });
  } catch (error) {
    console.error('Error getting saved formations:', error);
    return res.status(500).json({ success: false, message: 'خطا در دریافت ترکیب‌ها' });
  }
});

// حذف ترکیب ذخیره شده
router.delete('/:id', authMiddleware(), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req));
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const before = user.squad?.savedFormations || [];
    const after = before.filter((item) => {
      const itemId = item?._id || item?.id || item?.formationId;
      return !itemId || toId(itemId) !== toId(req.params.id);
    });
    if (after.length === before.length) {
      return res.status(404).json({ success: false, message: 'ترکیب ذخیره‌شده یافت نشد' });
    }

    user.squad.savedFormations = after;
    await user.save();
    return res.json({ success: true, message: 'ترکیب حذف شد' });
  } catch (error) {
    console.error('Error deleting formation:', error);
    return res.status(500).json({ success: false, message: 'خطا در حذف ترکیب' });
  }
});;

// اعمال ترکیب فعلی به بازی
async function applyCurrentFormation(req, res) {
  try {
    const user = await User.findById(getUserId(req));
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const validation = validateStartingEleven(user);
    if (!validation.valid) return res.status(400).json({ success: false, message: validation.message });

    const power = calculateTeamPower(user);
    user.teamPower = power.teamPower;
    user.squad.applied = true;
    user.squad.appliedAt = new Date();
    await user.save();

    return res.json({ success: true, message: 'ترکیب اعمال شد', ...power });
  } catch (error) {
    console.error('Error applying formation:', error);
    return res.status(500).json({ success: false, message: 'خطا در اعمال ترکیب' });
  }
}

router.post('/apply/current', authMiddleware(), applyCurrentFormation);

router.post('/apply/:formationId', authMiddleware(), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req));
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const saved = (user.squad?.savedFormations || []).find((item) => {
      const savedId = item?._id || item?.id || item?.formationId;
      return savedId && toId(savedId) === toId(req.params.formationId);
    });
    if (!saved) return res.status(404).json({ success: false, message: 'ترکیب ذخیره‌شده یافت نشد' });

    let savedPlayers = saved.players;
    if (Array.isArray(savedPlayers)) {
      savedPlayers = Object.fromEntries(
        savedPlayers.map((item) => [item.positionId, {
          _id: item.playerId || item.playerData?._id || item._id
        }])
      );
    } else if (!savedPlayers && Array.isArray(saved.fieldPlayers)) {
      savedPlayers = Object.fromEntries(
        saved.fieldPlayers.map((item) => [item.positionId, {
          _id: item.playerId || item.playerData?._id
        }])
      );
    }

    const validated = getValidFieldPlayers(user, savedPlayers);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });

    user.squad.formation = saved.formation || user.squad.formation || '4-4-2';
    user.squad.fieldPlayers = validated.fieldPlayers;
    user.squad.gameStyle = saved.gameStyle || {};
    user.squad.specialRoles = saved.specialRoles || {};
    user.squad.gameStates = saved.gameStates || {};
    const validation = validateStartingEleven(user);
    if (!validation.valid) return res.status(400).json({ success: false, message: validation.message });

    const power = calculateTeamPower(user);
    user.teamPower = power.teamPower;
    user.squad.applied = true;
    user.squad.appliedAt = new Date();
    await user.save();

    return res.json({ success: true, message: 'ترکیب ذخیره‌شده اعمال شد', ...power });
  } catch (error) {
    console.error('Error applying saved formation:', error);
    return res.status(500).json({ success: false, message: 'خطا در اعمال ترکیب ذخیره‌شده' });
  }
});

// دریافت قدرت تیم فعلی
router.get('/team-power', authMiddleware(), async (req, res) => {
  try {
    const user = await User.findById(getUserId(req)).select('teamPower squad players').lean();
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const validation = validateStartingEleven(user);
    const power = validation.valid
      ? calculateTeamPower(user)
      : { basePower: 0, tacticBonus: 0, teamPower: 0 };

    return res.json({
      success: true,
      ...power,
      formation: user.squad?.formation || '4-4-2',
      fieldPlayersCount: user.squad?.fieldPlayers?.length || 0
    });
  } catch (error) {
    console.error('Error getting team power:', error);
    return res.status(500).json({ success: false, message: 'خطا در دریافت قدرت تیم' });
  }
});

// آپدیت بازیکنان حین بازی (تعویضات)
router.post('/substitute', authMiddleware(), async (req, res) => {
  try {
    const userId = getUserId(req);
    const { playerIdOut, playerIdIn, positionId } = req.body || {};
    if (!playerIdOut || !playerIdIn || typeof positionId !== 'string' || !positionId) {
      return res.status(400).json({ success: false, message: 'اطلاعات تعویض ناقص است' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const fieldPlayers = user.squad?.fieldPlayers || [];
    const outIndex = fieldPlayers.findIndex((item) => toId(item.playerId) === toId(playerIdOut));
    if (outIndex < 0) return res.status(400).json({ success: false, message: 'بازیکن خروجی در ترکیب نیست' });

    const incoming = (user.players || []).find((player) => toId(player._id) === toId(playerIdIn));
    if (!incoming) return res.status(400).json({ success: false, message: 'بازیکن ورودی متعلق به تیم شما نیست' });
    if (fieldPlayers.some((item) => toId(item.playerId) === toId(playerIdIn))) {
      return res.status(400).json({ success: false, message: 'بازیکن ورودی از قبل در ترکیب است' });
    }

    const used = Number(user.squad?.substitutionsUsed || 0);
    if (used >= 5) return res.status(400).json({ success: false, message: 'حداکثر ۵ تعویض مجاز است' });

    fieldPlayers[outIndex] = {
      positionId,
      playerId: incoming._id,
      playerData: {
        _id: incoming._id,
        name: incoming.name,
        number: incoming.number,
        position: incoming.position,
        overall: incoming.overall,
        skills: incoming.skills
      }
    };

    user.squad.fieldPlayers = fieldPlayers;
    user.squad.substitutionsUsed = used + 1;
    user.squad.applied = true;
    user.teamPower = calculateTeamPower(user).teamPower;
    await user.save();

    return res.json({ success: true, message: 'تعویض انجام شد', substitutionsUsed: used + 1 });
  } catch (error) {
    console.error('Error substituting player:', error);
    return res.status(500).json({ success: false, message: 'خطا در تعویض' });
  }
});

module.exports = router;
