const mongoose = require('mongoose');
const axios = require('axios');
const Offer = require('../models/Offer');
const Player = require('../models/Player');
const User = require('../models/user');

function normalizePosition(rawPos) {
  const pos = (rawPos || '').toString().toUpperCase();
  if (['GK', 'GOALKEEPER', 'DR'].includes(pos)) return 'GK';
  if (['CB', 'LB', 'RB', 'FB', 'LWB', 'RWB', 'SW', 'WB', 'DCB', 'LCB', 'RCB'].includes(pos)) return 'DF';
  if (['ST', 'CF', 'FW', 'FWD', 'SS', 'TS', 'LW', 'RW'].includes(pos)) return 'FW';
  return 'MF';
}

function calculateTeamPower(user) {
  const players = (user.players || []).slice(0, 11);
  if (players.length === 0) return 0;
  const posWeights = { GK: 1.2, DF: 1.1, MF: 1.0, FW: 0.9 };
  const power = players.reduce((sum, p) => {
    const weight = posWeights[p.position] || 1;
    return sum + ((p.overall || 50) * weight);
  }, 0);
  return Math.round(power / players.length);
}

function baseUrl() {
  return process.env.API_URL || `http://localhost:${process.env.PORT || 5003}`;
}

// آدرس کامل تصویر برای نمایش در کلاینت
function resolveImageUrl(images) {
  if (!images || images.length === 0) return null;
  const img = images[0];
  if (img.startsWith('http://') || img.startsWith('https://')) return img;
  if (img.startsWith('/uploads/')) return `${baseUrl()}${img}`;
  return `${baseUrl()}/uploads/players/${img}`;
}

// مسیر نسبی برای ذخیره در user.players (همان squad.js)
function resolveImagePath(images) {
  if (!images || images.length === 0) return null;
  const img = images[0];
  if (img.startsWith('http://') || img.startsWith('https://')) return img;
  if (img.startsWith('/uploads/')) return img;
  return `/uploads/players/${img}`;
}

class OfferService {
  // ---------- آفرهای فعال (نمایش عمومی) ----------
  async getActiveOffers() {
    const now = new Date();
    const offers = await Offer.find({ status: 'active', expiresAt: { $gt: now } })
      .populate('players', 'name position images skills priceCash')
      .sort({ expiresAt: 1 });

    return offers.map((offer) => {
      const obj = offer.toObject();
      obj.players = (obj.players || []).map((p) => ({
        _id: p._id,
        name: p.name,
        position: p.position,
        skills: p.skills,
        priceCash: p.priceCash,
        imageUrl: resolveImageUrl(p.images)
      }));
      obj.secondsLeft = Math.max(0, Math.floor((new Date(obj.expiresAt) - now) / 1000));
      return obj;
    });
  }

  // ---------- جزئیات یک آفر (برای صفحه پرداخت) ----------
  async getOfferById(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const offer = await Offer.findById(id)
      .populate('players', 'name position images skills priceCash');
    if (!offer) return null;
    const obj = offer.toObject();
    obj.players = (obj.players || []).map((p) => ({
      _id: p._id,
      name: p.name,
      position: p.position,
      skills: p.skills,
      priceCash: p.priceCash,
      imageUrl: resolveImageUrl(p.images)
    }));
    return obj;
  }

  // ---------- ساخت آفر (ادمین) ----------
  async createOffer({ title, description, playerIds, price, durationHours }) {
    if (!title || !title.trim()) throw new Error('عنوان آفر الزامی است');
    if (!Array.isArray(playerIds) || playerIds.length === 0) {
      throw new Error('حداقل یک بازیکن برای آفر انتخاب کنید');
    }
    const validIds = playerIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== playerIds.length) throw new Error('آی‌دی بازیکن نامعتبر است');
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) throw new Error('قیمت (تومان) باید عددی بزرگ‌تر از صفر باشد');

    const hours = Number(durationHours) > 0 ? Number(durationHours) : 48;

    const players = await Player.find({ _id: { $in: validIds } });
    if (players.length !== validIds.length) {
      throw new Error('یکی از بازیکنان انتخاب‌شده در فروشگاه یافت نشد');
    }

    const originalTotal = players.reduce((sum, p) => sum + (p.priceCash || 0), 0);

    const offer = new Offer({
      title: title.trim(),
      description: (description || '').trim(),
      players: players.map((p) => p._id),
      price: priceNum,
      originalTotal,
      durationHours: hours,
      expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
      status: 'active'
    });
    await offer.save();
    return offer;
  }

  // ---------- لیست همه آفرها (ادمین) ----------
  async listOffers() {
    const now = new Date();
    const offers = await Offer.find()
      .populate('players', 'name position priceCash')
      .sort({ createdAt: -1 });

    return offers.map((offer) => {
      const obj = offer.toObject();
      obj.isExpired = obj.status === 'active' && new Date(obj.expiresAt) <= now;
      obj.secondsLeft = Math.max(0, Math.floor((new Date(obj.expiresAt) - now) / 1000));
      return obj;
    });
  }

  // ---------- حذف آفر (ادمین) ----------
  async deleteOffer(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) throw new Error('آی‌دی آفر نامعتبر است');
    const offer = await Offer.findById(id);
    if (!offer) throw new Error('آفر یافت نشد');
    if (offer.status === 'sold') {
      throw new Error('آفر فروخته‌شده برای ثبت تاریخچه قابل حذف نیست');
    }
    await offer.deleteOne();
  }

  // ---------- درخواست پرداخت آفر (فقط پول واقعی) ----------
  async createOfferPayment(userId, offerId, mobile = '', email = '') {
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    const offer = await Offer.findById(offerId);
    if (!offer) throw new Error('آفر یافت نشد');
    if (offer.status !== 'active') throw new Error('این آفر دیگر در دسترس نیست');
    if (new Date(offer.expiresAt) <= new Date()) {
      offer.status = 'expired';
      await offer.save();
      throw new Error('این آفر منقضی شده است');
    }

    // محدودیت ۲۰ بازیکن تیم
    const teamPlayerCount = (user.players || []).length;
    const remainingSlots = 20 - teamPlayerCount;
    if (offer.players.length > remainingSlots) {
      throw new Error(`تیم شما فقط ${remainingSlots} جای خالی دارد ولی این آفر ${offer.players.length} بازیکن دارد. اول چند بازیکن را بفروشید`);
    }

    const { Transaction } = await import('../models/Transaction.js');
    const { ZARINPAL_CONFIG } = await import('../config/zarinpal.js');

    const transaction = new Transaction({
      user: userId,
      amount: offer.price,
      package: {
        type: 'offer',
        offerId: offer._id,
        title: offer.title,
        price: offer.price,
        description: `آفر ویژه: ${offer.title}`,
        playersCount: offer.players.length
      },
      status: 'pending'
    });
    await transaction.save();

    const origin = `http://localhost:${process.env.PORT || 5003}`;
    const paymentData = {
      merchant_id: ZARINPAL_CONFIG.merchantId,
      amount: offer.price,
      callback_url: process.env.OFFER_PAYMENT_CALLBACK_URL || `${origin}/api/offer/verify`,
      description: `خرید آفر ویژه "${offer.title}" - تیم ${user.teamName || user.username}`,
      metadata: {
        mobile,
        email,
        offerId: offer._id.toString()
      }
    };

    try {
      const response = await axios.post(`${ZARINPAL_CONFIG.baseURL}request.json`, paymentData);
      if (response.data.data && response.data.data.authority) {
        transaction.authority = response.data.data.authority;
        await transaction.save();

        return {
          paymentURL: `${ZARINPAL_CONFIG.baseURL.replace('/payment/', '')}/pg/StartPay/${response.data.data.authority}`,
          authority: response.data.data.authority,
          transactionId: transaction._id
        };
      }
      throw new Error('خطا در ارتباط با درگاه پرداخت');
    } catch (error) {
      transaction.status = 'failed';
      await transaction.save();
      throw new Error('خطا در ایجاد درخواست پرداخت. لطفا دوباره تلاش کنید');
    }
  }

  // ---------- تأیید پرداخت (کال‌بک زرین‌پال) ----------
  async verifyOfferPayment(authority, status) {
    const { Transaction } = await import('../models/Transaction.js');
    const { ZARINPAL_CONFIG } = await import('../config/zarinpal.js');

    if (!authority) throw new Error('Authority یافت نشد');

    const transaction = await Transaction.findOne({ authority });
    if (!transaction) throw new Error('تراکنش یافت نشد');
    if (!transaction.package || transaction.package.type !== 'offer') {
      throw new Error('این تراکنش مربوط به آفر ویژه نیست');
    }

    if (status !== 'OK') {
      transaction.status = 'failed';
      await transaction.save();
      throw new Error('پرداخت توسط کاربر لغو شد');
    }

    try {
      const verifyData = {
        merchant_id: ZARINPAL_CONFIG.merchantId,
        authority,
        amount: transaction.amount
      };

      const response = await axios.post(`${ZARINPAL_CONFIG.baseURL}verify.json`, verifyData);

      if (response.data.data && response.data.data.code === 100) {
        transaction.status = 'verified';
        transaction.refId = response.data.data.ref_id;
        transaction.zarinpalData = response.data.data;
        await transaction.save();

        // اهدای بازیکن‌ها؛ اگر آفر پیش‌تر فروخته/منقضی شده باشد خطا می‌دهد
        // و تراکنش verified می‌ماند تا ادمین آن را پیگیری/عودت کند.
        await this.fulfillOffer(transaction);

        return {
          success: true,
          refId: response.data.data.ref_id,
          amount: transaction.amount,
          package: transaction.package
        };
      }

      transaction.status = 'failed';
      await transaction.save();
      throw new Error('پرداخت ناموفق بود');
    } catch (error) {
      // فقط اگر هنوز verified نشده باشد، وضعیت را failed بگذار
      if (transaction.status !== 'verified') {
        transaction.status = 'failed';
        await transaction.save();
      }
      throw error;
    }
  }

  // ---------- وب‌هوک زرین‌پال ----------
  async handleOfferWebhook(webhookData) {
    const { authority, status, ref_id } = webhookData || {};
    const { Transaction } = await import('../models/Transaction.js');

    if (!authority) throw new Error('Authority در وب‌هوک یافت نشد');

    const transaction = await Transaction.findOne({ authority });
    if (!transaction) throw new Error('تراکنش یافت نشد');

    // وب‌هوک پکیج‌های دیگر (نه آفر) را نادیده بگیر
    if (!transaction.package || transaction.package.type !== 'offer') {
      return { success: true, ignored: true };
    }

    transaction.webhookData = webhookData;

    if (status === 'success' && ref_id) {
      if (!transaction.zarinpalData) {
        transaction.status = 'success';
        transaction.refId = ref_id;
        await transaction.save();
        await this.fulfillOffer(transaction);
      }
      return { success: true, message: 'وب‌هوک آفر با موفقیت پردازش شد' };
    }

    transaction.status = 'failed';
    await transaction.save();
    throw new Error('پرداخت در وب‌هوک ناموفق بود');
  }

  // ---------- اهدای بازیکن‌ها به تیم کاربر ----------
  async fulfillOffer(transaction) {
    // گرفتن اتمیک: فقط اولین پرداخت موفق آفر را "sold" می‌کند
    const offer = await Offer.findOneAndUpdate(
      { _id: transaction.package.offerId, status: 'active', expiresAt: { $gt: new Date() } },
      { status: 'sold', soldTo: transaction.user, soldAt: new Date() },
      { new: true }
    );
    if (!offer) {
      throw new Error('این آفر پیش از این فروخته شده یا منقضی شده است. مبلغ پرداختی به حساب شما عودت داده می‌شود.');
    }

    const user = await User.findById(transaction.user);
    if (!user) throw new Error('کاربر یافت نشد');

    const players = await Player.find({ _id: { $in: offer.players } });
    if (players.length === 0) {
      throw new Error('بازیکنان این آفر در فروشگاه یافت نشدند');
    }

    const shareCost = Math.round(offer.price / players.length);

    for (const shopPlayer of players) {
      const skillValues = Object.values(shopPlayer.skills || {});
      const overall = skillValues.length
        ? Math.round(skillValues.reduce((a, b) => a + b, 0) / skillValues.length)
        : 50;

      user.players.push({
        name: shopPlayer.name,
        position: normalizePosition(shopPlayer.position),
        image: resolveImagePath(shopPlayer.images),
        skills: shopPlayer.skills || {},
        age: 25,
        overall,
        contract: {
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          originalCost: shareCost,
          isBasePlayer: false
        },
        isInjured: false
      });
    }

    user.teamPower = calculateTeamPower(user);
    await user.save();

    // آپدیت لحظه‌ای کلاینت
    let io = null;
    try { io = require('../app').io; } catch (_) {}
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: user.coins,
        banknotes: user.banknotes,
        playersCount: user.players.length,
        teamPower: user.teamPower,
        players: user.players
      });
    }

    return {
      message: `بازیکنان آفر «${offer.title}» به تیم شما اضافه شدند`,
      playersCount: players.length,
      teamPower: user.teamPower
    };
  }
}

module.exports = new OfferService();
