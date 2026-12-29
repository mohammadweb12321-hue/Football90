const User = require('../models/user');

class ContractService {
  
  // تمدید قرارداد بازیکن
  static async renewPlayerContract(userId, playerId) {
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');
    const player = user.players.id(playerId);
    if (!player) throw new Error('بازیکن یافت نشد');

    const renewalCost = Math.max(0, Math.floor(Number(player.contract?.originalCost || 0) / 3));
    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        coins: { $gte: renewalCost },
        'players._id': playerId
      },
      {
        $inc: { coins: -renewalCost },
        $set: { 'players.$.contract.expiresAt': newExpiry }
      },
      { new: true }
    );

    if (!updatedUser) {
      const latest = await User.findById(userId);
      if (!latest || !latest.players.id(playerId)) throw new Error('بازیکن یافت نشد');
      throw new Error('سکه کافی برای تمدید قرارداد نیست یا قرارداد هم‌زمان تغییر کرده است');
    }

    return { success: true, renewalCost, newExpiry };
  }

  // تمدید قرارداد سرمربی
  static async renewCoachContract(userId) {
    const user = await User.findById(userId);
    if (!user || !user.coach) throw new Error('سرمربی یافت نشد');

    const renewalCost = Math.max(0, Math.floor(Number(user.coach.contract?.originalCost || 0) / 3));
    const previousExpiry = user.coach.contract?.expiresAt || null;
    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const updatedUser = await User.findOneAndUpdate(
      { _id: userId, coins: { $gte: renewalCost }, 'coach.contract.expiresAt': previousExpiry },
      {
        $inc: { coins: -renewalCost },
        $set: { 'coach.contract.expiresAt': newExpiry }
      },
      { new: true }
    );

    if (!updatedUser) throw new Error('سکه کافی نیست یا قرارداد مربی هم‌زمان تغییر کرده است');
    return { success: true, renewalCost, newExpiry };
  }

  // بررسی قراردادهای منقضی شده
  static async checkExpiredContracts() {
    const now = new Date();
    
    // بازیکنان
    const usersWithExpiredPlayers = await User.find({
      'players.contract.expiresAt': { $lt: now }
    });

    for (const user of usersWithExpiredPlayers) {
      const expiredPlayers = user.players.filter(player => 
        new Date(player.contract.expiresAt) < now && !player.contract.isBasePlayer
      );

      const expiredIds = new Set(expiredPlayers.map((player) => player._id.toString()));
      for (const player of expiredPlayers) {
        user.players.pull(player._id);
        console.log(`📝 Player ${player.name} removed from ${user.teamName} due to expired contract`);
      }

      user.squad.fieldPlayers = (user.squad?.fieldPlayers || []).filter(
        (item) => !expiredIds.has(item.playerId?.toString())
      );
      if (user.squad.fieldPlayers.length < 11) user.squad.applied = false;

      if (expiredPlayers.length > 0) {
        await user.save();
      }
    }

    // سرمربیان
    const usersWithExpiredCoach = await User.find({
      'coach.contract.expiresAt': { $lt: now }
    });

    for (const user of usersWithExpiredCoach) {
      // بازگشت به سرمربی پیش‌فرض
      user.coach = {
        name: 'فیروز کریمی',
        quality: 1,
        contract: {
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 سال
          originalCost: 0
        }
      };

      await user.save();
      console.log(`👔 Coach reset to default for ${user.teamName}`);
    }
  }

  // خرید بازیکن از فروشگاه
  static async buyPlayerFromShop(userId, playerData, cost) {
    const safeCost = Number(cost);
    if (!Number.isFinite(safeCost) || safeCost <= 0) throw new Error('قیمت بازیکن نامعتبر است');

    const newPlayer = {
      ...playerData,
      contract: {
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        originalCost: safeCost,
        isBasePlayer: false
      }
    };

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        coins: { $gte: safeCost },
        $expr: { $lt: [{ $size: { $ifNull: ['$players', []] } }, 22] }
      },
      {
        $inc: { coins: -safeCost },
        $push: { players: newPlayer }
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      const latest = await User.findById(userId);
      if (!latest) throw new Error('کاربر یافت نشد');
      if (latest.players.length >= 22) throw new Error('تیم کامل است');
      throw new Error('سکه کافی نیست یا خرید هم‌زمان تغییر کرده است');
    }

    return updatedUser.players[updatedUser.players.length - 1];
  }
}

module.exports = ContractService;
