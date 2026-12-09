const express = require('express');
const router = express.Router();
const User = require('../models/user');

// دریافت رنکینگ تیم‌ها (بر اساس teamPower)
// دریافت رنکینگ تیم‌ها (بر اساس teamPower)
router.get('/rankings/teams', async (req, res) => {
  try {
    const users = await User.find({
      teamName: { $exists: true, $ne: '', $ne: null },
      players: { $exists: true, $ne: [] }
    })
    .select('teamName teamPower league players championships')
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

// اهدای جوایز ماهانه (توسط cron job یا دستی فراخوانی می‌شود)
router.post('/rewards/distribute', async (req, res) => {
  try {
    // دریافت تیم‌های برتر
    const topTeams = await User.find({
      teamName: { $exists: true, $ne: '', $ne: null },
      players: { $exists: true, $ne: [], $gt: 0 }
    })
    .sort({ teamPower: -1 })
    .limit(3)
    .lean();

    // دریافت بازیکنان برتر
    const users = await User.find({
      'players.0': { $exists: true }
    }).lean();

    const allPlayers = [];
    for (const user of users) {
      if (user.players && Array.isArray(user.players) && user.players.length > 0) {
        user.players.forEach(player => {
          allPlayers.push({
            player,
            teamName: user.teamName || user.username,
            userId: user._id
          });
        });
      }
    }

    allPlayers.sort((a, b) => b.player.overall - a.player.overall);
    const topPlayers = allPlayers.slice(0, 3);

    // جوایز تیم‌ها
    const teamRewards = [
      { coins: 3000000, banknotes: 100 },
      { coins: 2000000, banknotes: 70 },
      { coins: 1000000, banknotes: 50 }
    ];

    let distributedCount = 0;
    const distributedTeams = [];
    const distributedPlayers = [];

    for (let i = 0; i < topTeams.length; i++) {
      const team = topTeams[i];
      const reward = teamRewards[i];

      await User.findByIdAndUpdate(team._id, {
        $inc: { coins: reward.coins, banknotes: reward.banknotes },
        $inc: { championships: 1 }
      });

      distributedTeams.push({
        teamName: team.teamName || team.username,
        rank: i + 1,
        coins: reward.coins,
        banknotes: reward.banknotes
      });
      distributedCount++;
    }

    // جوایز بازیکنان
    const playerRewards = [
      { coins: 3000000, banknotes: 100 },
      { coins: 2000000, banknotes: 70 },
      { coins: 1000000, banknotes: 50 }
    ];

    for (let i = 0; i < topPlayers.length; i++) {
      const topPlayer = topPlayers[i];
      const reward = playerRewards[i];

      await User.findByIdAndUpdate(topPlayer.userId, {
        $inc: { coins: reward.coins, banknotes: reward.banknotes }
      });

      distributedPlayers.push({
        playerName: topPlayer.player.name,
        teamName: topPlayer.teamName,
        rank: i + 1,
        coins: reward.coins,
        banknotes: reward.banknotes
      });
      distributedCount++;
    }

    const io = require('../app').io;
    distributedTeams.forEach(team => {
      const user = topTeams.find(t => (t.teamName || t.username) === team.teamName);
      if (user && io) {
        io.to(`user:${user._id.toString()}`).emit('user:update', {
          coins: user.coins,
          banknotes: user.banknotes
        });
      }
    });

    res.json({
      success: true,
      message: `جوایز ماهانه به ${distributedCount} تیم و بازیکن اهدا شد`,
      distributedTeams,
      distributedPlayers
    });
  } catch (error) {
    console.error('Error distributing rewards:', error);
    res.status(500).json({ success: false, message: 'خطا در اهدای جوایز' });
  }
});

module.exports = router;
