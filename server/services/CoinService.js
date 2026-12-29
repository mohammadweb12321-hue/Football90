const User = require('../models/user');
const { FACILITY_DATA } = require('../config/constants');

function getIO() {
  if (global.io) return global.io;
  try {
    return require('../app').io || null;
  } catch (_) {
    return null;
  }
}

const FACILITY_TYPES = Object.keys(FACILITY_DATA);

class CoinService {
  static getFacilityConfig(facilityType) {
    if (!FACILITY_TYPES.includes(facilityType)) {
      throw new Error('نوع امکانات نامعتبر است');
    }
    return FACILITY_DATA[facilityType];
  }

  static calculateCollectableCoins(user, facilityType) {
    const config = this.getFacilityConfig(facilityType);
    const facility = user?.facilities?.[facilityType];
    if (!facility) return 0;

    const level = Math.min(Math.max(Number(facility.level) || 1, 1), config.maxLevel);
    const productionRate = Number(config.production[level - 1]) || 0;
    const now = new Date();
    const lastCollection = facility.lastCollection ? new Date(facility.lastCollection) : now;
    const hoursPassed = Math.max(0, (now.getTime() - lastCollection.getTime()) / 3600000);
    const maxCoins = productionRate * 10;
    const producedCoins = Math.min(productionRate * hoursPassed, maxCoins);
    // currentCoins فقط مقدار نمایشیِ کش‌شده توسط job است؛
    // جمع‌کردن آن با تولید محاسبه‌شده باعث دوبرابر شدن درآمد می‌شد.
    return Math.min(producedCoins, maxCoins);
  }

  static async collectCoins(userId, facilityType) {
    this.getFacilityConfig(facilityType);
    const path = `facilities.${facilityType}`;
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    const facility = user.facilities?.[facilityType];
    if (!facility) throw new Error('اطلاعات امکانات کاربر یافت نشد');

    const collectableCoins = Math.floor(this.calculateCollectableCoins(user, facilityType));
    if (collectableCoins <= 0) throw new Error('سکه‌ای برای جمع‌آوری وجود ندارد');

    const previousCollection = facility.lastCollection ? new Date(facility.lastCollection) : null;
    const now = new Date();
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        [`${path}.lastCollection`]: previousCollection,
        coins: { $gte: 0 }
      },
      {
        $inc: { coins: collectableCoins },
        $set: {
          [`${path}.currentCoins`]: 0,
          [`${path}.lastCollection`]: now
        }
      },
      { new: true }
    );

    if (!updatedUser) {
      throw new Error('این برداشت هم‌زمان در درخواست دیگری انجام شده؛ موجودی را تازه‌سازی کنید');
    }

    const socket = getIO();
    if (socket) {
      socket.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
        coins: updatedUser.coins,
        banknotes: updatedUser.banknotes || 0,
        teamPower: updatedUser.teamPower || 0,
        facilities: updatedUser.facilities
      });
    }
    return collectableCoins;
  }

  static async upgradeFacility(userId, facilityType) {
    const config = this.getFacilityConfig(facilityType);
    const path = `facilities.${facilityType}`;
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    const facility = user.facilities?.[facilityType];
    if (!facility) throw new Error('اطلاعات امکانات کاربر یافت نشد');

    const currentLevel = Number(facility.level) || 1;
    if (currentLevel >= config.maxLevel) throw new Error('این امکان به حداکثر سطح رسیده است');

    const upgradeCost = Number(config.upgradeCost[currentLevel]) || 0;
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        [`${path}.level`]: currentLevel,
        coins: { $gte: upgradeCost }
      },
      {
        $inc: { coins: -upgradeCost },
        $set: {
          [`${path}.level`]: currentLevel + 1,
          [`${path}.lastCollection`]: new Date(),
          [`${path}.currentCoins`]: 0
        }
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      const latest = await User.findById(userId).select('coins');
      if (latest && latest.coins < upgradeCost) throw new Error('سکه کافی نیست');
      throw new Error('سطح امکانات هم‌زمان تغییر کرده؛ دوباره تلاش کنید');
    }

    const socket = getIO();
    if (socket) {
      socket.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
        coins: updatedUser.coins,
        banknotes: updatedUser.banknotes || 0,
        teamPower: updatedUser.teamPower || 0,
        facilities: updatedUser.facilities
      });
    }
    return updatedUser;
  }

  static async produceCoinsForAllUsers() {
    console.log('🔄 Producing coins for all users...');
    const users = await User.find({}).select('facilities');
    const batchSize = 100;

    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      await Promise.all(batch.map(async (user) => {
        const updates = {};
        const facilityUpdates = {};
        const collectionSnapshot = {};

        for (const facilityType of FACILITY_TYPES) {
          const facility = user.facilities?.[facilityType];
          if (!facility) continue;

          collectionSnapshot[`facilities.${facilityType}.lastCollection`] =
            facility.lastCollection ? new Date(facility.lastCollection) : null;
          const config = this.getFacilityConfig(facilityType);
          const level = Math.min(Math.max(Number(facility.level) || 1, 1), config.maxLevel);
          const collectable = this.calculateCollectableCoins(user, facilityType);
          const maxCoins = (Number(config.production[level - 1]) || 0) * 10;
          const newCurrentCoins = Math.min(Math.floor(collectable), maxCoins);
          updates[`facilities.${facilityType}.currentCoins`] = newCurrentCoins;
          facilityUpdates[facilityType] = { currentCoins: newCurrentCoins, level };
        }

        if (Object.keys(updates).length) {
          // اگر برداشت در همین فاصله انجام شده باشد، snapshot قدیمی نباید موجودی نمایشی را برگرداند.
          await User.updateOne(
            { _id: user._id, ...collectionSnapshot },
            { $set: updates }
          );
        }

        const socket = getIO();
        if (socket && Object.keys(facilityUpdates).length) {
          socket.to(`user:${user._id.toString()}`).emit('facility:update', { facilities: facilityUpdates });
        }
      }));
    }

    console.log(`✅ Produced coins for ${users.length} users`);
  }

  static async addMatchIncome(userId, facilityType, matchId) {
    const config = this.getFacilityConfig(facilityType);
    if (!matchId) throw new Error('شناسه مسابقه برای ثبت درآمد الزامی است');

    const user = await User.findById(userId).select(`facilities.${facilityType}`);
    const facility = user?.facilities?.[facilityType];
    if (!user || !facility) return 0;

    const level = Math.min(Math.max(Number(facility.level) || 1, 1), config.maxLevel);
    const income = Math.floor((Number(config.production[level - 1]) || 0) * 0.5);
    if (income <= 0) return 0;

    const idempotencyKey = `${String(matchId)}:${facilityType}`;
    const result = await User.updateOne(
      { _id: userId, processedMatchIncomeKeys: { $ne: idempotencyKey } },
      {
        $inc: { coins: income },
        $addToSet: { processedMatchIncomeKeys: idempotencyKey }
      }
    );

    if (result.modifiedCount === 1) {
      const updatedUser = await User.findById(userId).select('coins banknotes teamPower');
      const socket = getIO();
      if (socket) socket.to(`user:${userId.toString()}`).emit('user:update', {
        coins: updatedUser?.coins || 0,
        banknotes: updatedUser?.banknotes || 0,
        teamPower: updatedUser?.teamPower || 0
      });
    }
    return result.modifiedCount === 1 ? income : 0;
  }
}

module.exports = CoinService;
