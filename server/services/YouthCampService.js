const User = require('../models/user');
const { FACILITY_DATA } = require('../config/constants');
const mongoose = require('mongoose');

class YouthCampService {
  
  // جذب بازیکن جدید
  static async recruitPlayer(userId) {
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    const youthCampLevel = Math.min(
      Math.max(Number(user.facilities?.youthCamp?.level) || 1, 1),
      FACILITY_DATA.youthCamp.maxLevel
    );
    const overall = FACILITY_DATA.youthCamp.playerOverall[youthCampLevel - 1];
    const position = this.generatePosition();
    const base = 50;
    const newPlayer = {
      _id: new mongoose.Types.ObjectId(),
      name: this.generatePlayerName(),
      age: 18,
      overall,
      position,
      skills: {
        speed: base + Math.floor(Math.random() * 15),
        shot: base + Math.floor(Math.random() * 15),
        pass: base + Math.floor(Math.random() * 15),
        stamina: base + Math.floor(Math.random() * 15),
        defense: base + Math.floor(Math.random() * 15),
        dribble: base + Math.floor(Math.random() * 15),
        physical: base + Math.floor(Math.random() * 15)
      },
      contract: {
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        originalCost: 2000,
        isBasePlayer: false
      },
      isInjured: false
    };

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        $expr: { $lt: [{ $size: { $ifNull: ['$players', []] } }, 22] }
      },
      { $push: { players: newPlayer } },
      { new: true, runValidators: true }
    );
    if (!updatedUser) throw new Error('تیم کامل است. حداکثر ۲۲ بازیکن مجاز است');

    if (!updatedUser.squad?.applied) {
      const total = updatedUser.players.reduce((sum, player) => sum + (Number(player.overall) || 0), 0);
      updatedUser.teamPower = Math.round(total / Math.max(1, updatedUser.players.length));
      await updatedUser.save();
    }

    return newPlayer;
  }

  // اخراج بازیکن
  static async firePlayer(userId, playerId) {
    if (!mongoose.isValidObjectId(playerId)) throw new Error('شناسه بازیکن نامعتبر است');

    let user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    const now = new Date();
    const lastReset = user.monthlyStats?.lastReset ? new Date(user.monthlyStats.lastReset) : null;
    if (!lastReset || now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
      await User.updateOne(
        { _id: userId, 'monthlyStats.lastReset': lastReset },
        { $set: { 'monthlyStats.playersFired': 0, 'monthlyStats.lastReset': now } }
      );
    }

    user = await User.findOneAndUpdate(
      {
        _id: userId,
        'players._id': playerId,
        $expr: { $lt: [{ $ifNull: ['$monthlyStats.playersFired', 0] }, 3] }
      },
      {
        $pull: {
          players: { _id: playerId },
          'squad.fieldPlayers': { playerId }
        },
        $inc: { 'monthlyStats.playersFired': 1 }
      },
      { new: true }
    );

    if (!user) {
      const latest = await User.findById(userId).select('monthlyStats.playersFired');
      if (!latest) throw new Error('کاربر یافت نشد');
      if ((latest.monthlyStats?.playersFired || 0) >= 3) {
        throw new Error('حداکثر ۳ بازیکن در ماه می‌توانید اخراج کنید');
      }
      throw new Error('بازیکن یافت نشد یا قبلاً از تیم خارج شده است');
    }

    if ((user.squad?.fieldPlayers || []).length < 11) {
      user.squad.applied = false;
      const total = (user.players || []).reduce((sum, player) => sum + (Number(player.overall) || 0), 0);
      user.teamPower = Math.round(total / Math.max(1, user.players.length));
      await user.save();
    }

    return { success: true, remainingFires: Math.max(0, 3 - (user.monthlyStats?.playersFired || 0)) };
  }

  // بررسی بازنشستگی
  static async checkRetirements() {
    const users = await User.find({
      'players.age': { $gte: 38 }
    });

    for (const user of users) {
      if (!user.players) continue;
      
      const retiredPlayers = user.players.filter(player => player.age >= 38);
      
      const retiredIds = new Set(retiredPlayers.map((player) => player._id.toString()));
      for (const player of retiredPlayers) {
        user.players.pull(player._id);
      }
      user.squad.fieldPlayers = (user.squad?.fieldPlayers || []).filter(
        (item) => !retiredIds.has(item.playerId?.toString())
      );
      if (user.squad.fieldPlayers.length < 11) user.squad.applied = false;

      if (retiredPlayers.length > 0) {
        await user.save();
        console.log(`✅ ${retiredPlayers.length} players retired for user ${user.username}`);
      }
    }
  }

  // تولید نام بازیکن
  static generatePlayerName() {
    const firstNames = ['علی', 'محمد', 'حسین', 'رضا', 'امیر', 'سجاد', 'پارسا', 'کامیاب', 'مهدی', 'عباس'];
    const lastNames = ['محمدی', 'رضایی', 'حسینی', 'کریمی', 'جعفری', 'مهدوی', 'نوری', 'کاویانی', 'رحیمی', 'نجفی'];
    
    return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${
      lastNames[Math.floor(Math.random() * lastNames.length)]
    }`;
  }

  // تولید پست تصادفی
  static generatePosition() {
    const positions = ['GK', 'DF', 'MF', 'FW'];
    const weights = [1, 4, 4, 3];
    
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;
    
    for (let i = 0; i < positions.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return positions[i];
      }
    }
    
    return 'MF';
  }
}

module.exports = YouthCampService;
