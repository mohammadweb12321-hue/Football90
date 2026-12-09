const User = require('../models/user');
const { FACILITY_DATA } = require('../config/constants');

// برای دسترسی به io، از export ماژول اصلی سرور استفاده می‌کنیم
let io;
try { io = require('../app').io; } catch (_) { io = null; }

class CoinService {
  
  // محاسبه سکه‌های قابل برداشت
  static calculateCollectableCoins(user, facilityType) {
    const facility = user.facilities[facilityType];
    if (!facility) return 0;
    
    const productionRate = FACILITY_DATA[facilityType].production[facility.level - 1];
    
    const now = new Date();
    const lastCollection = facility.lastCollection || now;
    const hoursPassed = (now.getTime() - lastCollection.getTime()) / (1000 * 60 * 60);
    
    const maxCoins = productionRate * 10;
    const producedCoins = Math.min(productionRate * hoursPassed, maxCoins);
    
    return Math.min(producedCoins + (facility.currentCoins || 0), maxCoins);
  }

  // برداشت سکه – اصلاح شده
  static async collectCoins(userId, facilityType) {
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    // محاسبه سکه‌های قابل برداشت
    const collectableCoins = Math.floor(this.calculateCollectableCoins(user, facilityType));
    
    if (collectableCoins <= 0) {
      throw new Error('سکه‌ای برای جمع‌آوری وجود ندارد');
    }

    // اضافه کردن به موجودی کاربر
    user.coins = (user.coins || 0) + collectableCoins;
    
    // به‌روز‌رسانی facility
    if (!user.facilities[facilityType]) {
      user.facilities[facilityType] = {
        level: 1,
        lastCollection: new Date(),
        currentCoins: 0
      };
    }
    
    // ریست lastCollection و صفر کردن currentCoins
    user.facilities[facilityType].currentCoins = 0;
    user.facilities[facilityType].lastCollection = new Date();
    
    await user.save();

    // ارسال بروزرسانی به کلاینت خاص این کاربر
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: user.coins,
        banknotes: user.banknotes || 0,
        teamPower: user.teamPower || 0,
        facilities: user.facilities
      });
      console.log(`Emit به کاربر ${user._id}: coins جدید = ${user.coins}`);
    }
    
    return collectableCoins;
  }

  // ارتقاء facility – اصلاح شده
  static async upgradeFacility(userId, facilityType) {
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    if (!user.facilities[facilityType]) {
      user.facilities[facilityType] = {
        level: 1,
        lastCollection: new Date(),
        currentCoins: 0
      };
    }

    const facility = user.facilities[facilityType];
    const currentLevel = facility.level;
    
    if (currentLevel >= 20) {
      throw new Error('حداکثر سطح رسیده است');
    }

    const upgradeCost = FACILITY_DATA[facilityType].upgradeCost[currentLevel];
    
    if ((user.coins || 0) < upgradeCost) {
      throw new Error('سکه کافی نیست');
    }

    user.coins -= upgradeCost;
    facility.level = currentLevel + 1;
    facility.lastCollection = new Date();
    facility.currentCoins = 0; // ریست سکه‌های تولید شده بعد از ارتقا
    
    await user.save();

    // emit بعد از ارتقا
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: user.coins,
        teamPower: user.teamPower || 0,
        facilities: user.facilities
      });
    }

    return user;
  }

  // تولید سکه برای همه کاربران – با emit برای به‌روز‌رسانی currentCoins
  static async produceCoinsForAllUsers() {
    console.log('🔄 Producing coins for all users...');
    
    const users = await User.find({});
    const batchSize = 100;
    
    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      
      const updatePromises = batch.map(async user => {
        const updates = {};
        const facilityUpdates = {};
        
        ['sponsor', 'stadium', 'tvRights', 'youthCamp'].forEach(facilityType => {
          if (user.facilities && user.facilities[facilityType]) {
            const collectable = this.calculateCollectableCoins(user, facilityType);
            const maxCoins = FACILITY_DATA[facilityType].production[user.facilities[facilityType].level - 1] * 10;
            const newCurrentCoins = Math.min(collectable, maxCoins);
            
            updates[`facilities.${facilityType}.currentCoins`] = newCurrentCoins;
            facilityUpdates[facilityType] = {
              currentCoins: newCurrentCoins,
              level: user.facilities[facilityType].level
            };
          }
        });
        
        await User.updateOne(
          { _id: user._id },
          { $set: updates }
        );

        // emit به کاربر خاص برای به‌روز‌رسانی currentCoins
        if (io) {
          io.to(`user:${user._id.toString()}`).emit('facility:update', {
            facilities: facilityUpdates
          });
        }
      });
      
      await Promise.all(updatePromises);
    }
    
    console.log(`✅ Produced coins for ${users.length} users`);
  }

  // درآمد از مسابقه برای یک امکانات
  static async addMatchIncome(userId, facilityType) {
    const user = await User.findById(userId);
    if (!user || !user.facilities || !user.facilities[facilityType]) return;

    const facility = user.facilities[facilityType];
    const rate = FACILITY_DATA[facilityType].production[Math.min(facility.level - 1, 19)] || 0;
    const income = Math.floor(rate * 0.5);
    if (income > 0) {
      user.coins = (user.coins || 0) + income;
      await user.save();
      if (io) {
        io.to(`user:${user._id.toString()}`).emit('user:update', {
          coins: user.coins,
          banknotes: user.banknotes || 0,
          teamPower: user.teamPower || 0
        });
      }
    }
  }
}

module.exports = CoinService;
