const express = require('express');
const router = express.Router();
const User = require('../models/user');
const authMiddleware = require('../Middleware/auth');

// دریافت رنکینگ تیم‌ها (بر اساس teamPower)
// دریافت رنکینگ تیم‌ها (بر اساس teamPower)
router.get('/rankings/teams', async (req, res) => {
  try {
    const users = await User.find({
      teamName: { $exists: true, $nin: ['', null] },
      'players.0': { $exists: true }
    })
    .select('username teamName teamPower league players championships')
    .sort({ teamPower: -1 })
    .limit(20)
    .lean();

    const rankings = users.map((user, index) => ({
      rank: index + 1,
      teamName: user.teamName || user.username || 'تیم نامشخص',
      teamPower: user.teamPower || 0,
      championships: user.championships || 0,
      playersCount: (user.players || []).length,
      league: user.league?.currentLeague || ''
    }));

    res.json({
      success: true,
      rankings,
      total: rankings.length
    });
  } catch (error) {
    console.error('Error getting team rankings:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت رنکینگ تیم‌ها' });
  }
});


// دریافت رنکینگ بازیکنان (بر اساس overall)
// دریافت رنکینگ بازیکنان (بر اساس overall)
router.get('/rankings/players', async (req, res) => {
  try {
    const users = await User.find({
      'players': { $exists: true, $ne: [] }
    }).lean();

    const allPlayers = [];

    for (const user of users) {
      const teamName = user.teamName || user.username || 'تیم نامشخص';
      
      if (user.players && Array.isArray(user.players) && user.players.length > 0) {
        user.players.forEach(player => {
          if (player && typeof player === 'object') {
            allPlayers.push({
              playerName: player.name || 'نامشخص',
              overall: player.overall || 50,
              teamName: teamName,
              position: player.position || 'MF',
              skills: player.skills || {},
              age: player.age || 25
            });
          }
        });
      }
    }

    // مرتب‌سازی بر اساس overall
    allPlayers.sort((a, b) => (b.overall || 0) - (a.overall || 0));

    const rankings = allPlayers.slice(0, 20).map((player, index) => ({
      rank: index + 1,
      playerName: player.playerName,
      overall: player.overall,
      teamName: player.teamName,
      position: player.position
    }));

    res.json({
      success: true,
      rankings,
      total: rankings.length
    });
  } catch (error) {
    console.error('Error getting player rankings:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت رنکینگ بازیکنان' });
  }
});


// دریافت اطلاعات جوایز ماهانه
router.get('/rewards/monthly', async (req, res) => {
  try {
    // محاسبه زمان باقی‌مانده تا پایان ماه
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const diff = endOfMonth - now;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    // جوایز
    const rewards = {
      teams: [
        { rank: 1, coins: 3000000, banknotes: 100 },
        { rank: 2, coins: 2000000, banknotes: 70 },
        { rank: 3, coins: 1000000, banknotes: 50 }
      ],
      players: [
        { rank: 1, coins: 3000000, banknotes: 100 },
        { rank: 2, coins: 2000000, banknotes: 70 },
        { rank: 3, coins: 1000000, banknotes: 50 }
      ]
    };

    res.json({
      success: true,
      countdown: { days, hours, minutes, seconds },
      rewards
    });
  } catch (error) {
    console.error('Error getting monthly rewards:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت جوایز' });
  }
});

// اهدای جوایز ماهانه (فقط مدیر؛ هر حساب حداکثر یک‌بار در هر ماه)
router.post('/rewards/distribute', authMiddleware(['admin']), async (req, res) => {
  try {
    const monthKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit'
    }).format(new Date()).slice(0, 7);

    const topTeams = await User.find({
      teamName: { $exists: true, $nin: ['', null] },
      'players.0': { $exists: true }
    }).sort({ teamPower: -1 }).limit(3).select('_id username teamName').lean();

    const users = await User.find({ 'players.0': { $exists: true } })
      .select('_id username teamName players.name players.overall')
      .lean();

    const allPlayers = [];
    for (const user of users) {
      for (const player of user.players || []) {
        allPlayers.push({
          player,
          teamName: user.teamName || user.username,
          userId: user._id
        });
      }
    }
    allPlayers.sort((a, b) => (Number(b.player.overall) || 0) - (Number(a.player.overall) || 0));
    const topPlayers = allPlayers.slice(0, 3);

    const teamRewards = [
      { coins: 3000000, banknotes: 100 },
      { coins: 2000000, banknotes: 70 },
      { coins: 1000000, banknotes: 50 }
    ];
    const playerRewards = [
      { coins: 3000000, banknotes: 100 },
      { coins: 2000000, banknotes: 70 },
      { coins: 1000000, banknotes: 50 }
    ];

    const rewardByUser = new Map();
    const addReward = (userId, reward, field) => {
      const key = String(userId);
      const current = rewardByUser.get(key) || {
        userId,
        coins: 0,
        banknotes: 0,
        championships: 0,
        teamRanks: [],
        playerRanks: []
      };
      current.coins += reward.coins;
      current.banknotes += reward.banknotes;
      if (field === 'team') current.championships += 1;
      rewardByUser.set(key, current);
      return current;
    };

    topTeams.forEach((team, index) => {
      const reward = teamRewards[index];
      addReward(team._id, reward, 'team').teamRanks.push({
        teamName: team.teamName || team.username,
        rank: index + 1,
        ...reward
      });
    });

    topPlayers.forEach((entry, index) => {
      const reward = playerRewards[index];
      addReward(entry.userId, reward, 'player').playerRanks.push({
        playerName: entry.player.name,
        teamName: entry.teamName,
        rank: index + 1,
        ...reward
      });
    });

    const distributedTeams = [];
    const distributedPlayers = [];
    const io = require('../app').io;

    for (const reward of rewardByUser.values()) {
      const updatedUser = await User.findOneAndUpdate(
        { _id: reward.userId, monthlyRewardMonth: { $ne: monthKey } },
        {
          $inc: {
            coins: reward.coins,
            banknotes: reward.banknotes,
            championships: reward.championships
          },
          $set: { monthlyRewardMonth: monthKey }
        },
        { new: true }
      ).select('_id coins banknotes');

      if (!updatedUser) continue;
      distributedTeams.push(...reward.teamRanks);
      distributedPlayers.push(...reward.playerRanks);
      if (io) {
        io.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
          coins: updatedUser.coins,
          banknotes: updatedUser.banknotes
        });
      }
    }

    return res.json({
      success: true,
      month: monthKey,
      message: `جوایز ماهانه به ${distributedTeams.length} تیم و ${distributedPlayers.length} بازیکن اهدا شد`,
      distributedTeams,
      distributedPlayers
    });
  } catch (error) {
    console.error('Error distributing monthly rewards:', error);
    return res.status(500).json({ success: false, message: 'خطا در اهدای جوایز ماهانه' });
  }
});

module.exports = router;
