const User = require('../models/user');

const MAX_DAY = 10;
const TIMEZONE = 'Asia/Tehran';

// کلید تاریخ YYYY-MM-DD در تایم‌زون تهران
function tehranDateKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

// محاسبه وضعیت چرخه ۱۰ روزه
function computeState(user) {
  const dr = user.dailyReward || {};
  const day = dr.day || 0; // روز دریافت‌شده در این چرخه (0..10)
  const lastClaimAt = dr.lastClaimAt ? new Date(dr.lastClaimAt) : null;
  const now = new Date();
  const todayKey = tehranDateKey(now);
  const yesterdayKey = tehranDateKey(new Date(now.getTime() - 86400000));

  let canClaim = false;
  let nextDay = 1;
  let alreadyToday = false;
  let cycleDone = false;
  let streakBroken = false;

  if (!lastClaimAt) {
    canClaim = true;
    nextDay = 1;
  } else {
    const lastKey = tehranDateKey(lastClaimAt);
    if (lastKey === todayKey) {
      alreadyToday = true;
      nextDay = day >= MAX_DAY ? 1 : day + 1;
      cycleDone = day >= MAX_DAY;
    } else if (lastKey === yesterdayKey) {
      canClaim = true;
      nextDay = day >= MAX_DAY ? 1 : day + 1;
    } else if (lastKey < yesterdayKey) {
      canClaim = true;
      nextDay = 1;
      streakBroken = day > 0;
    } else {
      // lastKey > todayKey (اختلاف ساعت) -> فرض بر گرفتن امروز
      alreadyToday = true;
      nextDay = day >= MAX_DAY ? 1 : day + 1;
      cycleDone = day >= MAX_DAY;
    }
  }

  // چند روز از چرخه فعلی دریافت شده
  let doneCount;
  if (alreadyToday) doneCount = day;
  else doneCount = Math.max(0, nextDay - 1);

  const days = [];
  for (let i = 1; i <= MAX_DAY; i++) {
    let status = 'locked';
    if (i <= doneCount) status = 'done';
    else if (i === nextDay && canClaim) status = 'today';
    days.push({ day: i, banknotes: i, status });
  }

  return {
    day,
    canClaim,
    nextDay,
    alreadyToday,
    cycleDone,
    streakBroken,
    days,
    banknotes: user.banknotes || 0
  };
}

// دریافت جایزه امروز
async function claim(userId) {
  const user = await User.findById(userId);
  if (!user) throw new Error('کاربر یافت نشد');

  const state = computeState(user);
  if (!state.canClaim) {
    if (state.alreadyToday) throw new Error('شما امروز جایزه‌تان را گرفته‌اید');
    throw new Error('جایزه فعلا قابل دریافت نیست');
  }

  const previousClaimAt = user.dailyReward?.lastClaimAt
    ? new Date(user.dailyReward.lastClaimAt)
    : null;
  const now = new Date();
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      'dailyReward.lastClaimAt': previousClaimAt
    },
    {
      $set: {
        'dailyReward.day': state.nextDay,
        'dailyReward.lastClaimAt': now
      },
      $inc: { banknotes: state.nextDay }
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new Error('جایزه امروز قبلاً در درخواست دیگری دریافت شده است');
  }

  let io = null;
  try { io = require('../app').io; } catch (_) {}
  if (io) {
    io.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
      coins: updatedUser.coins,
      banknotes: updatedUser.banknotes
    });
  }

  const newState = computeState(updatedUser);
  return { ...newState, claimedBanknotes: state.nextDay };
}

module.exports = { computeState, claim, MAX_DAY, TIMEZONE };
