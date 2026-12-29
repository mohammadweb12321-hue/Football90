const mongoose = require('mongoose');
const axios = require('axios');
const Offer = require('../models/Offer');
const Player = require('../models/Player');
const User = require('../models/user');
const Transaction = require('../models/Transaction');
const { ZARINPAL_CONFIG } = require('../config/zarinpal');

function normalizePosition(rawPos) {
  const pos = (rawPos || '').toString().toUpperCase();
  if (['GK', 'GOALKEEPER'].includes(pos)) return 'GK';
  if (['CB', 'LB', 'RB', 'FB', 'LWB', 'RWB', 'SW', 'WB', 'DCB', 'LCB', 'RCB', 'DR', 'DL', 'DEF'].includes(pos)) return 'DF';
  if (['ST', 'CF', 'FW', 'FWD', 'SS', 'TS', 'LW', 'RW'].includes(pos)) return 'FW';
  return 'MF';
}

function calculateTeamPower(user) {
  const players = user.players || [];
  if (players.length === 0) return 0;
  const total = players.reduce((sum, player) => sum + (Number(player.overall) || 0), 0);
  return Math.round(total / players.length);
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
    if (['sold', 'processing'].includes(offer.status)) {
      throw new Error('آفر فروخته‌شده برای ثبت تاریخچه قابل حذف نیست');
    }
    await offer.deleteOne();
  }

  // ---------- درخواست پرداخت آفر (فقط پول واقعی) ----------
  async createOfferPayment(userId, offerId, mobile = '', email = '') {
    const user = await User.findById(userId);
    if (!user) throw new Error('کاربر یافت نشد');

    if (!mongoose.Types.ObjectId.isValid(offerId)) throw new Error('شناسه آفر نامعتبر است');
    const offer = await Offer.findById(offerId);
    if (!offer) throw new Error('آفر یافت نشد');
    if (offer.status !== 'active') throw new Error('این آفر دیگر در دسترس نیست');
    if (new Date(offer.expiresAt) <= new Date()) {
      offer.status = 'expired';
      await offer.save();
      throw new Error('این آفر منقضی شده است');
    }

    // محدودیت ۲۲ بازیکن تیم
    const teamPlayerCount = (user.players || []).length;
    const remainingSlots = 22 - teamPlayerCount;
    if (offer.players.length > remainingSlots) {
      throw new Error(`تیم شما فقط ${remainingSlots} جای خالی دارد ولی این آفر ${offer.players.length} بازیکن دارد. اول چند بازیکن را بفروشید`);
    }
    const ownedShopPlayerIds = new Set((user.players || []).map((player) => player.shopPlayerId?.toString()).filter(Boolean));
    if (offer.players.some((playerId) => ownedShopPlayerIds.has(playerId.toString()))) {
      throw new Error('تیم شما بعضی از بازیکنان این آفر را از قبل دارد');
    }


    if (!ZARINPAL_CONFIG.merchantId || ZARINPAL_CONFIG.merchantId.includes('xxxx')) {
      throw new Error('شناسه پذیرنده زرین‌پال در تنظیمات سرور ثبت نشده است');
    }
    const callbackURL = process.env.OFFER_PAYMENT_CALLBACK_URL ||
      (process.env.NODE_ENV === 'production' ? '' : `http://localhost:${process.env.PORT || 5003}/api/offer/verify`);
    if (!callbackURL || (process.env.NODE_ENV === 'production' && /localhost|127\\.0\\.0\\.1/i.test(callbackURL))) {
      throw new Error('آدرس بازگشت پرداخت آفر در سرور تنظیم نشده است');
    }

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

    const paymentData = {
      merchant_id: ZARINPAL_CONFIG.merchantId,
      amount: offer.price * 10,
      callback_url: callbackURL,
      description: `خرید آفر ویژه "${offer.title}" - تیم ${user.teamName || user.username}`,
      metadata: {
        mobile: mobile || undefined,
        email: email || user.email || undefined,
        offerId: offer._id.toString()
      }
    };

    try {
      const response = await axios.post(`${ZARINPAL_CONFIG.baseURL}request.json`, paymentData, { timeout: 15000 });
      if (response.data?.data?.code === 100 && response.data?.data?.authority) {
        transaction.authority = response.data.data.authority;
        await transaction.save();

        return {
          paymentURL: `${ZARINPAL_CONFIG.startPayURL}${response.data.data.authority}`,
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
    if (!authority || typeof authority !== 'string') throw new Error('Authority یافت نشد');

    const transaction = await Transaction.findOne({ authority });
    if (!transaction) throw new Error('تراکنش یافت نشد');
    if (!transaction.package || transaction.package.type !== 'offer') {
      throw new Error('این تراکنش مربوط به آفر ویژه نیست');
    }

    if (transaction.status === 'verified' || transaction.creditedAt) {
      return {
        success: true,
        refId: transaction.refId,
        amount: transaction.amount,
        package: transaction.package,
        alreadyProcessed: true
      };
    }

    if (status !== 'OK') {
      await Transaction.updateOne(
        { _id: transaction._id, status: 'pending', creditedAt: null },
        { $set: { status: 'failed' } }
      );
      throw new Error('پرداخت توسط کاربر لغو شد');
    }

    const response = await axios.post(
      `${ZARINPAL_CONFIG.baseURL}verify.json`,
      {
        merchant_id: ZARINPAL_CONFIG.merchantId,
        authority,
        amount: transaction.amount * 10
      },
      { timeout: 15000 }
    );

    const gatewayData = response.data?.data;
    if (![100, 101].includes(gatewayData?.code)) {
      await Transaction.updateOne(
        { _id: transaction._id, status: 'pending', creditedAt: null },
        { $set: { status: 'failed', zarinpalData: response.data || {} } }
      );
      throw new Error(response.data?.errors?.message || 'پرداخت ناموفق بود');
    }

    await Transaction.updateOne(
      { _id: transaction._id, status: { $in: ['pending', 'verifying'] } },
      {
        $set: {
          status: 'verifying',
          refId: String(gatewayData.ref_id || ''),
          zarinpalData: response.data
        }
      }
    );

    const result = await this.fulfillOffer(transaction);
    await Transaction.updateOne(
      { _id: transaction._id, creditedAt: null },
      {
        $set: {
          status: 'verified',
          creditedAt: new Date(),
          refId: String(gatewayData.ref_id || ''),
          zarinpalData: response.data
        }
      }
    );

    return {
      success: true,
      refId: String(gatewayData.ref_id || ''),
      amount: transaction.amount,
      package: transaction.package,
      fulfillment: result
    };
  }

  // ---------- وب‌هوک زرین‌پال ----------
  async handleOfferWebhook(webhookData) {
    const { authority, status } = webhookData || {};
    if (!authority) throw new Error('Authority در وب‌هوک یافت نشد');

    const transaction = await Transaction.findOne({ authority });
    if (!transaction) throw new Error('تراکنش یافت نشد');
    if (!transaction.package || transaction.package.type !== 'offer') {
      return { success: true, ignored: true };
    }

    await Transaction.updateOne(
      { _id: transaction._id },
      { $set: { webhookData } }
    );

    // داده وب‌هوک به‌تنهایی قابل اعتماد نیست؛ تأیید نهایی از خود زرین‌پال گرفته می‌شود.
    if (status !== 'success' && status !== 'OK') {
      throw new Error('پرداخت در وب‌هوک موفق اعلام نشده است');
    }
    return this.verifyOfferPayment(authority, 'OK');
  }

  // ---------- اهدای بازیکن‌ها به تیم کاربر ----------
  async fulfillOffer(transaction) {
    const offerId = transaction.package?.offerId;
    if (!offerId || !mongoose.isValidObjectId(offerId)) {
      throw new Error('شناسه آفر در تراکنش معتبر نیست');
    }

    const user = await User.findById(transaction.user);
    if (!user) throw new Error('کاربر یافت نشد');

    const offer = await Offer.findById(offerId);
    if (!offer) throw new Error('آفر یافت نشد');

    const alreadyFulfilled = (user.processedOfferIds || []).some(
      (id) => id.toString() === offerId.toString()
    );
    if (alreadyFulfilled) {
      if (offer.status === 'processing' && offer.soldTo?.toString() === user._id.toString()) {
        await Offer.updateOne({ _id: offerId, status: 'processing' }, { $set: { status: 'sold' } });
      }
      return { alreadyProcessed: true, playersCount: offer.players.length };
    }

    const players = await Player.find({ _id: { $in: offer.players } });
    if (players.length !== offer.players.length || players.length === 0) {
      throw new Error('بازیکنان این آفر در فروشگاه یافت نشدند');
    }

    const ownedShopPlayerIds = new Set((user.players || []).map((player) => player.shopPlayerId?.toString()).filter(Boolean));
    if (players.some((player) => ownedShopPlayerIds.has(player._id.toString()))) {
      throw new Error('تیم شما بعضی از بازیکنان این آفر را از قبل دارد');
    }

    const newPlayers = players.map((shopPlayer) => {
      const rawSkills = shopPlayer.skills || {};
      const skillKeys = ['speed', 'shot', 'pass', 'stamina', 'defense', 'dribble', 'physical'];
      const skills = {
        speed: Number(rawSkills.speed) || 60,
        shot: Number(rawSkills.shot) || 60,
        pass: Number(rawSkills.pass) || 60,
        stamina: Number(rawSkills.stamina || rawSkills.power) || 60,
        defense: Number(rawSkills.defense) || 60,
        dribble: Number(rawSkills.dribble) || 60,
        physical: Number(rawSkills.physical || rawSkills.power) || 60
      };
      const values = skillKeys.map((key) => Math.min(99, Math.max(1, skills[key])));
      const overall = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
      return {
        _id: new mongoose.Types.ObjectId(),
        shopPlayerId: shopPlayer._id,
        name: shopPlayer.name,
        position: normalizePosition(shopPlayer.position),
        image: resolveImagePath(shopPlayer.images),
        skills: Object.fromEntries(skillKeys.map((key, index) => [key, values[index]])),
        age: 25,
        overall,
        contract: {
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          originalCost: Math.round(offer.price / players.length),
          isBasePlayer: false
        },
        isInjured: false
      };
    });

    const now = new Date();
    if (offer.status === 'active') {
      const claimed = await Offer.findOneAndUpdate(
        { _id: offerId, status: 'active', expiresAt: { $gt: now } },
        { $set: { status: 'processing', soldTo: user._id, soldAt: now } },
        { new: true }
      );
      if (!claimed) {
        const latestOffer = await Offer.findById(offerId);
        if (latestOffer?.status !== 'processing' || latestOffer.soldTo?.toString() !== user._id.toString()) {
          throw new Error('این آفر پیش از این فروخته شده یا منقضی شده است');
        }
      }
    } else if (offer.status !== 'processing' || offer.soldTo?.toString() !== user._id.toString()) {
      throw new Error('این آفر پیش از این فروخته شده یا منقضی شده است');
    }

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        processedOfferIds: { $ne: offerId },
        'players.shopPlayerId': { $nin: players.map((player) => player._id) },
        $expr: {
          $lte: [
            { $add: [{ $size: { $ifNull: ['$players', []] } }, newPlayers.length] },
            22
          ]
        }
      },
      {
        $push: { players: { $each: newPlayers } },
        $addToSet: { processedOfferIds: offerId }
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      const latestUser = await User.findById(user._id).select('players processedOfferIds');
      const fulfilled = (latestUser?.processedOfferIds || []).some(
        (id) => id.toString() === offerId.toString()
      );
      if (!fulfilled) {
        throw new Error('ظرفیت تیم برای دریافت بازیکنان این آفر کافی نیست');
      }
    }

    const finalUser = updatedUser || await User.findById(user._id);
    finalUser.teamPower = calculateTeamPower(finalUser);
    await finalUser.save();

    await Offer.updateOne(
      { _id: offerId, status: 'processing', soldTo: user._id },
      { $set: { status: 'sold' } }
    );

    let io = null;
    try { io = require('../app').io; } catch (_) {}
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        coins: finalUser.coins,
        banknotes: finalUser.banknotes,
        playersCount: finalUser.players.length,
        teamPower: finalUser.teamPower,
        players: finalUser.players
      });
    }

    return {
      message: `بازیکنان آفر «${offer.title}» به تیم شما اضافه شدند`,
      playersCount: newPlayers.length,
      teamPower: finalUser.teamPower
    };
  }
}

module.exports = new OfferService();
