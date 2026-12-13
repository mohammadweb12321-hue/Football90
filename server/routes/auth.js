const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const authMiddleware = require('../Middleware/auth');

// ثبت‌نام
router.post('/register', async (req, res) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  try {
    if (!username || username.length < 3 || username.length > 20 || !email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
      return res.status(400).json({ success: false, message: 'نام کاربری، ایمیل معتبر و رمز عبور حداقل ۸ کاراکتری الزامی است' });
    }

    console.log('📝 درخواست ثبت‌نام:', { username, email });

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({ success: false, message: 'این نام کاربری قبلاً استفاده شده است' });
    }

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'کاربر قبلاً ثبت‌نام کرده' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    user = new User({
      username,
      email,
      password: hashedPassword,
      role: 'user',
      coins: 10000,
      banknotes: 10,
      teamName: `${username} تیم`,
      teamPower: 0,
    });

    await user.save();

    // payload یکسان با login برای سوکت و middleware (id لازم است)
    const payload = {
      id: user._id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    const userResponse = {
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      coins: user.coins,
      banknotes: user.banknotes,
      teamName: user.teamName,
      teamPower: user.teamPower,
      players: user.players || [],
      coach: user.coach || null,
      league: user.league || {},
      lineup: user.lineup || [],
      manager: user.manager || '',
      description: user.description || '',
      rank: user.rank || 0,
      teamLogo: user.teamLogo || null
    };

    res.json({
      success: true,
      token,
      user: userResponse,
      message: 'ثبت‌نام با موفقیت انجام شد!',
    });
  } catch (err) {
    console.error('خطا در ثبت‌نام:', err);
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'ایمیل یا نام کاربری قبلاً استفاده شده است' });
    }
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// ورود
router.post('/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  try {
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'ایمیل و رمز عبور الزامی است' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: 'کاربر یافت نشد' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'رمز عبور اشتباه است' });
    }

    // ساخت توکن واقعی
    const payload = { id: user._id, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    console.log('توکن واقعی ساخته شد برای کاربر:', user._id);

    const userResponse = {
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      coins: user.coins,
      banknotes: user.banknotes,
      teamName: user.teamName,
      teamPower: user.teamPower || 0,
      players: user.players || [],
      coach: user.coach || null,
      league: user.league || {},
      lineup: user.lineup || [],
      manager: user.manager || '',
      description: user.description || '',
      rank: user.rank || 0,
      teamLogo: user.teamLogo || null
    };

    res.json({
      success: true,
      token,
      user: userResponse,
      message: 'ورود با موفقیت انجام شد!'
    });
  } catch (err) {
    console.error('خطا در ورود:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// دریافت پروفایل (با احراز هویت) - با اطلاعات کامل
router.get('/profile', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    if (!userId) return res.status(401).json({ success: false, message: 'توکن نامعتبر' });
    console.log('درخواست /profile از کاربر:', userId);

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    const u = user.toObject ? user.toObject() : user;
    delete u.password;
    
    res.json({
      success: true,
      _id: u._id,
      username: u.username,
      email: u.email,
      role: u.role || 'user',
      coins: u.coins || 0,
      banknotes: u.banknotes || 0,
      teamName: u.teamName || '',
      manager: u.manager || '',
      description: u.description || '',
      teamLogo: u.teamLogo || null,
      teamCity: u.teamCity || '',
      teamPower: u.teamPower || 0,
      players: u.players || [],
      coach: u.coach || null,
      league: u.league || {},
      lineup: u.lineup || [],
      manager: u.manager || '',
      description: u.description || '',
      rank: u.rank || 0,
      teamLogo: u.teamLogo || null,
      facilities: u.facilities || {}
    });
  } catch (err) {
    console.error('خطا در /profile:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// به‌روزرسانی پروفایل (اختیاری)
router.put('/profile', authMiddleware(), async (req, res) => {
  const { teamName, manager, description } = req.body;
  const userId = req.user.id || req.user._id;
  if (!userId) return res.status(401).json({ success: false, message: 'توکن نامعتبر' });

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    if (typeof teamName === 'string') user.teamName = teamName.trim();
    if (typeof manager === 'string') user.manager = manager.trim();
    if (typeof description === 'string') user.description = description.trim();

    await user.save();

    // آپدیت realtime با سوکت (io از فایل اصلی)
    const io = require('../app').io;
    if (io) {
      io.to(`user:${user._id.toString()}`).emit('user:update', {
        teamName: user.teamName,
        coins: user.coins,
        banknotes: user.banknotes,
        teamPower: user.teamPower,
        players: user.players,
        coach: user.coach
      });
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        teamName: user.teamName,
        manager: user.manager,
        description: user.description,
        players: user.players,
        coach: user.coach
      }
    });
  } catch (err) {
    console.error('خطا در به‌روزرسانی پروفایل:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// روت ادمین (اختیاری)
router.get('/admin/users', authMiddleware(['admin']), async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({ success: true, users });
  } catch (err) {
    console.error('خطا در لیست کاربران ادمین:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// ========== مدیریت کاربران ==========

// ادمین کردن یک کاربر
router.post('/admin/promote-to-admin', authMiddleware(['admin']), async (req, res) => {
  const { userId } = req.body;
  
  try {
    if (!userId) {
      return res.status(400).json({ success: false, message: 'شناسه کاربر لازم است' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    user.role = 'admin';
    await user.save();

    console.log(`✅ کاربر ${user.username} به ادمین تبدیل شد`);

    res.json({
      success: true,
      message: 'کاربر با موفقیت به ادمین تبدیل شد',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('خطا در ادمین کردن:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// تنظیم پسورد برای کاربر (توسط ادمین)
router.post('/admin/set-password', authMiddleware(['admin']), async (req, res) => {
  const { userId, password } = req.body;
  
  try {
    if (!userId || !password) {
      return res.status(400).json({ success: false, message: 'شناسه کاربر و پسورد لازم است' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    await user.save();

    console.log(`✅ پسورد کاربر ${user.username} تنظیم شد`);

    res.json({
      success: true,
      message: 'پسورد با موفقیت تنظیم شد',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (err) {
    console.error('خطا در تنظیم پسورد:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// لیست کاربران با جزئیات کامل
router.get('/admin/users', authMiddleware(['admin']), async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({
      success: true,
      users,
      total: users.length,
      admins: users.filter(u => u.role === 'admin').length,
      regularUsers: users.filter(u => u.role === 'user').length
    });
  } catch (err) {
    console.error('خطا در لیست کاربران ادمین:', err);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});


module.exports = router;
