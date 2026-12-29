require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const playerRoutes = require('./routes/Player');
const { generateDefaultCoach, generateDefaultPlayers } = require('./utils/squadGenerator');
const multer = require('multer');

// multer for team logos
const teamStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads/teams'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.random().toString(36).slice(2) + path.extname(file.originalname));
  }
});
const uploadTeam = multer({ storage: teamStorage });

const { MatchSocket } = require('./sockets/MatchSocket');

// Import jobs
require('./jobs/CoinProductionJob');
require('./jobs/DailyJobs');
require('./jobs/LeagueJob');

// مدل‌ها
const User = require('./models/user');
const Match = require('./models/Match');
const VisitorEvent = require('./models/VisitorEvent');
const crypto = require('crypto');
const authRoutes = require('./routes/auth');
const authMiddleware = require('./Middleware/auth');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

// ensure uploads folders exist (مسیر مطلق نسبت به پوشه server)
const uploadsRoot = path.join(__dirname, 'uploads');
fs.mkdirSync(path.join(uploadsRoot, 'teams'), { recursive: true });
fs.mkdirSync(path.join(uploadsRoot, 'players'), { recursive: true });
fs.mkdirSync(path.join(uploadsRoot, 'coaches'), { recursive: true });

// تنظیم Socket.IO با CORS گسترده‌تر برای جلوگیری از قطع شدن
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:5173", "https://mohammadweb599-lang.github.io", "https://mohammadweb12321-hue.github.io"], // همه پورت‌های ممکن
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['polling', 'websocket'] // هر دو رو فعال rکن
});

// میدلورها
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:5173", "https://mohammadweb599-lang.github.io", "https://mohammadweb12321-hue.github.io"],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================== احراز هویت Socket.IO ====================
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  
  if (!token) {
    console.log('سوکت بدون توکن رد شد');
    return next(new Error('احراز هویت مورد نیاز است'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('توکن سوکت معتبر شد:', decoded._id || decoded.id);
    socket.user = decoded;
    next();
  } catch (err) {
    console.log('خطای verify سوکت:', err.message);
    next(new Error('توکن نامعتبر'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.user?._id || socket.user?.id;
  if (!userId) {
    console.log('سوکت بدون userId قطع شد');
    socket.disconnect();
    return;
  }

  console.log(`کاربر وصل شد: ${userId} | socket ID: ${socket.id}`);
  socket.join(`user:${userId}`);

  socket.emit('socket:connected', { 
    message: 'به سرور متصل شدید',
    userId 
  });

  socket.on('disconnect', (reason) => {
    console.log(`کاربر قطع شد: ${userId} | دلیل: ${reason}`);
  });
});

// برای MatchService و سایر سرویس‌هایی که از global.io استفاده می‌کنند
global.io = io;
module.exports.io = io;

// ==================== ROUTES ====================

// آمار بازدیدکنندگان یکتای صفحه اصلی (یک ثبت برای هر بازدیدکننده در هر روز)
app.post('/api/analytics/visit', async (req, res) => {
  try {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const ip = String(req.ip || req.socket?.remoteAddress || 'unknown').replace(/^::ffff:/, '');
    const userAgent = String(req.get('user-agent') || 'unknown').slice(0, 300);
    const secret = process.env.ANALYTICS_SALT || process.env.JWT_SECRET || 'football90-public-analytics';
    const fingerprint = crypto.createHmac('sha256', secret).update(ip + '|' + userAgent).digest('hex');
    await VisitorEvent.updateOne({ fingerprint, day }, { $setOnInsert: { fingerprint, day } }, { upsert: true });
    res.json({ success: true });
  } catch (error) {
    console.error('Analytics visit error:', error.message);
    res.status(500).json({ success: false, message: 'ثبت بازدید انجام نشد' });
  }
});

app.get('/api/analytics/public-stats', async (req, res) => {
  try {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const [allVisitorFingerprints, todayVisits, registeredUsers, totalVisitorDays] = await Promise.all([
      VisitorEvent.distinct('fingerprint'),
      VisitorEvent.countDocuments({ day: today }),
      User.countDocuments({}),
      VisitorEvent.countDocuments({})
    ]);
    const totalVisits = allVisitorFingerprints.length;
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, stats: { totalVisits, todayVisits, registeredUsers, totalVisitorDays } });
  } catch (error) {
    console.error('Analytics stats error:', error.message);
    res.status(500).json({ success: false, message: 'دریافت آمار انجام نشد' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// cup (جام حذفی) routes
const cupRoutes = require('./routes/cup');
app.use('/api/cup', cupRoutes);

// squad (خرید بازیکن/مربی، تمرین، facilities) routes
const squadRoutes = require('./routes/squad');
app.use('/api/squad', squadRoutes);
// رنکینگ و جوایز
app.use('/api/team', require('./routes/team'));
// لیگ
app.use('/api/league', require('./routes/league'));
// ترکیب و تاکتیک
app.use('/api/formation', require('./routes/formation'));
// تیکت و پشتیبانی
app.use('/api/ticket', require('./routes/ticket'));
// جام حذفی
// جام حذفی در بالا فقط یک‌بار mount شده است.


// ثبت‌نام تیم جدید (قبلی بدون تغییر)
app.post('/api/team/register', authMiddleware(), async (req, res) => {
  try {
    const { teamInfo, leagueInfo } = req.body || {};
    const userId = req.user.id || req.user._id;
    if (!teamInfo || typeof teamInfo.name !== 'string' || !teamInfo.name.trim()) {
      return res.status(400).json({ success: false, message: 'نام تیم الزامی است' });
    }
    if (userId == null) return res.status(401).json({ success: false, message: 'احراز هویت نامعتبر است' });
    
    console.log('📝 ثبت تیم جدید:', teamInfo.name);
    
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    
    if ((user.players || []).length > 0) {
      return res.status(400).json({ success: false, message: 'شما قبلاً تیم ثبت کرده‌اید' });
    }
    if (teamInfo.name.trim().length > 20) {
      return res.status(400).json({ success: false, message: 'نام تیم حداکثر ۲۰ کاراکتر است' });
    }
    user.teamName = teamInfo.name.trim();
    user.teamCity = typeof teamInfo.city === 'string' ? teamInfo.city.trim().slice(0, 60) : 'تهران';
    
    const leagueNames = ['لیگ محلات دسته ۳', 'لیگ محلات دسته ۲', 'لیگ محلات دسته ۱', 'لیگ استانی دسته ۳', 'لیگ استانی دسته ۲', 'لیگ استانی دسته ۱', 'لیگ برتر دسته ۳', 'لیگ برتر دسته ۲', 'لیگ برتر دسته ۱', 'لیگ ستارگان'];
    const selectedLeagueName = leagueNames[Number(leagueInfo?.leagueId) - 1] || leagueNames[0];
    
    user.league = {
      currentLeague: selectedLeagueName,
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      matchesPlayed: 0
    };
    
    // بودجه شروع از سرور تعیین می‌شود و از body کاربر پذیرفته نمی‌شود.
    user.coins = user.coins ?? 10000;
    
    user.facilities = {
      sponsor: { level: 1, lastCollection: new Date(), currentCoins: 0 },
      stadium: { level: 1, lastCollection: new Date(), currentCoins: 0 },
      tvRights: { level: 1, lastCollection: new Date(), currentCoins: 0 },
      youthCamp: { level: 1, lastCollection: new Date(), currentCoins: 0 }
    };
    
    user.players = generateBasePlayers();
    user.coach = {
      name: 'مربی پایه',
      quality: 1,
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: 0
      }
    };
    user.squad.formation = '4-4-2';
    user.squad.applied = false;

    await user.save();
    
    io.to(`user:${user._id.toString()}`).emit('user:update', {
      coins: user.coins,
      teamName: user.teamName,
      banknotes: user.banknotes || 0,
      teamPower: user.teamPower || 0
    });
    
    res.status(201).json({
      success: true,
      message: 'تیم ثبت شد',
      teamName: teamInfo.name,
      leagueName: selectedLeagueName,
      startingCoins: user.coins,
      playersCount: user.players.length
    });
  } catch (error) {
    console.error('خطا در ثبت تیم:', error);
    res.status(500).json({ success: false, message: 'خطا در ثبت تیم' });
  }
});

// روت جدید: ایجاد تیم (برای فرم SimpleTeamForm) — با بازیکنان پایه و امکانات
// Accepts either JSON or multipart/form-data with optional `teamLogo` file
app.post('/api/team/create', authMiddleware(), uploadTeam.single('teamLogo'), async (req, res) => {
  try {
    const { teamName, teamCity, league, players, formation, playStyle, primaryColor, secondaryColor } = req.body || {};
    const userId = req.user.id || req.user._id;
    const allowedFormations = ['4-4-2', '4-3-3', '3-5-2', '4-2-3-1', '5-3-2'];
    const allowedStyles = ['تهاجمی', 'متوازن', 'دفاعی', 'کنترلی'];
    const allowedLeagues = [
      'لیگ محلات دسته ۳', 'لیگ محلات دسته ۲', 'لیگ محلات دسته ۱',
      'لیگ استانی دسته ۳', 'لیگ استانی دسته ۲', 'لیگ استانی دسته ۱',
      'لیگ برتر دسته ۳', 'لیگ برتر دسته ۲', 'لیگ برتر دسته ۱', 'لیگ ستارگان',
      'لیگ محلات دسته 3', 'لیگ محلات دسته 2', 'لیگ محلات دسته 1',
      'لیگ استانی دسته 3', 'لیگ استانی دسته 2', 'لیگ استانی دسته 1',
      'لیگ برتر دسته 3', 'لیگ برتر دسته 2', 'لیگ برتر دسته 1'
    ];

    if (!userId) {
      return res.status(401).json({ success: false, message: 'احراز هویت نامعتبر است' });
    }
    if (typeof teamName !== 'string' || !teamName.trim() || teamName.trim().length > 20) {
      return res.status(400).json({ success: false, message: 'نام تیم باید بین ۱ تا ۲۰ کاراکتر باشد' });
    }
    if (league && !allowedLeagues.includes(league)) {
      return res.status(400).json({ success: false, message: 'لیگ انتخاب‌شده معتبر نیست' });
    }
    if (formation && !allowedFormations.includes(formation)) {
      return res.status(400).json({ success: false, message: 'ترکیب انتخاب‌شده معتبر نیست' });
    }
    if (playStyle && !allowedStyles.includes(playStyle)) {
      return res.status(400).json({ success: false, message: 'سبک بازی معتبر نیست' });
    }
    if (primaryColor && !/^#[0-9a-fA-F]{6}$/.test(primaryColor)) {
      return res.status(400).json({ success: false, message: 'رنگ اصلی معتبر نیست' });
    }
    if (secondaryColor && !/^#[0-9a-fA-F]{6}$/.test(secondaryColor)) {
      return res.status(400).json({ success: false, message: 'رنگ دوم معتبر نیست' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    const alreadyHasTeam = user.players && user.players.length > 0;
    if (alreadyHasTeam) {
      return res.status(400).json({ success: false, message: 'شما قبلاً تیم ثبت کرده‌اید' });
    }

    // ذخیره اطلاعات تیم
    user.teamName = (teamName || user.teamName || user.username + ' تیم').trim();
    user.teamCity = teamCity || 'تهران';
    user.league = {
      currentLeague: league || 'لیگ محلات دسته ۳',
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      matchesPlayed: 0
    };
    user.formation = formation || '4-3-3';
    user.playStyle = playStyle || 'متوازن';
    user.teamColors = {
      primary: primaryColor || '#1e88e5',
      secondary: secondaryColor || '#ff9800'
    };
    user.coins = user.coins ?? 10000;
    user.banknotes = user.banknotes ?? 10;

    // ذخیره بازیکنان - اگر بازیکنان انتخابی وجود دارد از آنها استفاده کن، در غیر این صورت بازیکنان پیش‌فرض
    if (players !== undefined) {
      if (!Array.isArray(players) || players.length !== 11) {
        return res.status(400).json({ success: false, message: 'برای ساخت تیم دقیقاً ۱۱ بازیکن انتخاب کنید' });
      }

      const ShopPlayer = require('./models/Player');
      const baseRoster = {
        1: { name: 'علیرضا حقیقی', position: 'GK', overall: 78, age: 28 },
        2: { name: 'امیرعلی مرادمند', position: 'GK', overall: 75, age: 25 },
        3: { name: 'میلاد محمدی', position: 'DF', overall: 76, age: 29 },
        4: { name: 'سعید عزت‌اللهی', position: 'DF', overall: 77, age: 27 },
        5: { name: 'مجید حسینی', position: 'DF', overall: 75, age: 26 },
        6: { name: 'شجاع خلیل‌زاده', position: 'DF', overall: 74, age: 24 },
        7: { name: 'علیرضا جهانبخش', position: 'MF', overall: 79, age: 28 },
        8: { name: 'احمد نوراللهی', position: 'MF', overall: 76, age: 27 },
        9: { name: 'سامان قدوس', position: 'MF', overall: 77, age: 26 },
        10: { name: 'مهدی طارمی', position: 'FW', overall: 81, age: 29 },
        11: { name: 'سردار آزمون', position: 'FW', overall: 80, age: 28 },
        12: { name: 'کریم انصاری‌فرد', position: 'FW', overall: 79, age: 25 }
      };
      const selectedKeys = new Set();
      const skillKeys = ['speed', 'shot', 'pass', 'stamina', 'defense', 'dribble', 'physical'];
      const normalizedPlayers = [];

      for (let index = 0; index < players.length; index += 1) {
        const selected = players[index] || {};
        let source;
        let uniqueKey;

        if (selected.shopPlayerId && mongoose.isValidObjectId(selected.shopPlayerId)) {
          uniqueKey = `shop:${String(selected.shopPlayerId)}`;
          const shopPlayer = await ShopPlayer.findById(selected.shopPlayerId).lean();
          if (!shopPlayer) {
            return res.status(400).json({ success: false, message: 'یکی از بازیکنان انتخاب‌شده دیگر در دسترس نیست' });
          }

          const rawPosition = String(shopPlayer.position || '').toUpperCase();
          let position = 'MF';
          if (rawPosition === 'GK' || rawPosition.includes('GOAL')) position = 'GK';
          else if (['DF', 'CB', 'LB', 'RB', 'DEF'].includes(rawPosition) || rawPosition.startsWith('D')) position = 'DF';
          else if (['FW', 'ST', 'CF', 'FWD', 'ATT'].includes(rawPosition) || rawPosition.startsWith('F')) position = 'FW';

          const rawSkills = shopPlayer.skills || {};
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
          source = {
            name: shopPlayer.name,
            age: 25,
            position,
            overall: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
            skills: Object.fromEntries(skillKeys.map((key, i) => [key, values[i]]))
          };
        } else {
          const baseId = Number(selected.basePlayerId);
          source = baseRoster[baseId];
          if (!source) {
            return res.status(400).json({ success: false, message: 'شناسه بازیکن پایه معتبر نیست' });
          }
          uniqueKey = `base:${baseId}`;
          source = {
            ...source,
            skills: {
              speed: 60, shot: 60, pass: 60, stamina: 60,
              defense: 60, dribble: 60, physical: 60
            }
          };
        }

        if (selectedKeys.has(uniqueKey)) {
          return res.status(400).json({ success: false, message: 'نمی‌توانید یک بازیکن را دوبار انتخاب کنید' });
        }
        selectedKeys.add(uniqueKey);
        if (typeof source.name !== 'string' || !source.name.trim() || source.name.trim().length > 60) {
          return res.status(400).json({ success: false, message: `نام بازیکن شماره ${index + 1} معتبر نیست` });
        }

        normalizedPlayers.push({
          name: String(source.name || '').trim(),
          age: source.age,
          overall: source.overall,
          position: source.position,
          skills: source.skills,
          contract: {
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            originalCost: 0,
            isBasePlayer: true
          },
          isInjured: false,
          injuryEndTime: null
        });
      }

      user.players = normalizedPlayers;
    } else {
      user.players = generateDefaultPlayers();
    }

    // مربی پیش‌فرض
    user.coach = generateDefaultCoach();

    // امکانات پیش‌فرض
    user.facilities = {
      sponsor: { level: 3, lastCollection: new Date(), currentCoins: 0 },
      stadium: { level: 3, lastCollection: new Date(), currentCoins: 0 },
      tvRights: { level: 3, lastCollection: new Date(), currentCoins: 0 },
      youthCamp: { level: 3, lastCollection: new Date(), currentCoins: 0 }
    };

    // محاسبه teamPower بر اساس میانگین قدرت بازیکنان
    if (user.players && user.players.length > 0) {
      const avgPower = user.players.reduce((sum, p) => sum + (p.overall || 60), 0) / user.players.length;
      user.teamPower = Math.round(avgPower);
    }

    // handle uploaded team logo
    if (req.file) {
      user.teamLogo = `/uploads/teams/${req.file.filename}`;
    }

    await user.save();

    io.to(`user:${user._id.toString()}`).emit('user:update', {
      teamName: user.teamName,
      teamCity: user.teamCity,
      coins: user.coins,
      banknotes: user.banknotes,
      teamPower: user.teamPower,
      formation: user.formation,
      playStyle: user.playStyle
    });

    res.json({
      success: true,
      message: 'تیم با موفقیت ایجاد شد',
      team: {
        name: user.teamName,
        city: user.teamCity,
        league: user.league.currentLeague,
        formation: user.formation,
        playStyle: user.playStyle,
        playersCount: user.players.length,
        teamPower: user.teamPower
      },
      user: {
        _id: user._id,
        username: user.username,
        teamName: user.teamName,
        teamCity: user.teamCity,
        coins: user.coins,
        banknotes: user.banknotes,
        teamPower: user.teamPower,
        formation: user.formation,
        playStyle: user.playStyle,
        teamColors: user.teamColors,
        players: user.players,
        coach: user.coach,
        league: user.league,
        facilities: user.facilities
      }
    });
  } catch (error) {
    console.error('خطا در ایجاد تیم:', error);
    res.status(500).json({ success: false, message: 'خطای سرور: ' + error.message });
  }
});

// خریدی بازیکن - اضافه کردن به تیم
app.post('/api/squad/buy-player', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { playerId, paymentType } = req.body || {}; // paymentType: 'coins' or 'banknotes'
    if (!['coins', 'banknotes'].includes(paymentType)) {
      return res.status(400).json({ success: false, message: 'نوع پرداخت نامعتبر است' });
    }
    const Player = require('./models/player');
    const shopPlayer = await Player.findById(playerId);
    
    if (!shopPlayer) {
      return res.status(404).json({ success: false, message: 'بازیکن در فروشگاه یافت نشد' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    // بررسی موجودی و ظرفیت تیم
    if ((user.players || []).length >= 22) {
      return res.status(400).json({ success: false, message: 'ظرفیت تیم تکمیل است' });
    }
    const cost = Number(paymentType === 'coins' ? shopPlayer.priceCoin : shopPlayer.priceCash);
    const userBalance = Number(paymentType === 'coins' ? user.coins : user.banknotes);
    if (!Number.isFinite(cost) || cost < 0) {
      return res.status(400).json({ success: false, message: 'قیمت بازیکن نامعتبر است' });
    }
    if (userBalance < cost) {
      return res.status(400).json({ success: false, message: 'موجودی کافی نیست' });
    }

    // کم کردن هزینه
    if (paymentType === 'coins') {
      user.coins -= cost;
    } else {
      user.banknotes -= cost;
    }

    // اضافه کردن بازیکن به تیم
    const newTeamPlayer = {
      name: shopPlayer.name,
      position: shopPlayer.position,
      age: 25,
      overall: 60,
      skills: shopPlayer.skills || {
        speed: 60,
        shot: 60,
        pass: 60,
        stamina: 60,
        defense: 60,
        dribble: 60,
        physical: 60
      },
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: cost,
        isBasePlayer: false
      },
      isInjured: false
    };

    user.players.push(newTeamPlayer);
    await user.save();

    io.to(`user:${userId}`).emit('user:update', {
      coins: user.coins,
      banknotes: user.banknotes,
      players: user.players
    });

    res.json({
      success: true,
      message: 'بازیکن با موفقیت خریداری شد',
      player: newTeamPlayer,
      balance: paymentType === 'coins' ? user.coins : user.banknotes
    });
  } catch (error) {
    console.error('خطا در خریدی بازیکن:', error);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// خریدی مربی - تغییر مربی تیم
app.post('/api/squad/buy-coach', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { coachId, paymentType } = req.body || {}; // paymentType: 'coins' or 'banknotes'
    if (!['coins', 'banknotes'].includes(paymentType)) {
      return res.status(400).json({ success: false, message: 'نوع پرداخت نامعتبر است' });
    }
    const Coach = require('./models/Coach');
    const shopCoach = await Coach.findById(coachId);
    
    if (!shopCoach) {
      return res.status(404).json({ success: false, message: 'مربی در فروشگاه یافت نشد' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    // بررسی موجودی
    const cost = Number(paymentType === 'coins' ? shopCoach.priceCoin : shopCoach.priceCash);
    const userBalance = Number(paymentType === 'coins' ? user.coins : user.banknotes);
    if (!Number.isFinite(cost) || cost < 0) {
      return res.status(400).json({ success: false, message: 'قیمت مربی نامعتبر است' });
    }
    if (userBalance < cost) {
      return res.status(400).json({ success: false, message: 'موجودی کافی نیست' });
    }

    // کم کردن هزینه
    if (paymentType === 'coins') {
      user.coins -= cost;
    } else {
      user.banknotes -= cost;
    }

    // تغییر مربی تیم
    user.coach = {
      name: shopCoach.image || 'مربی جدید',
      quality: shopCoach.groupTraining || 1,
      contract: {
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        originalCost: cost
      }
    };

    await user.save();

    io.to(`user:${userId}`).emit('user:update', {
      coins: user.coins,
      banknotes: user.banknotes,
      coach: user.coach
    });

    res.json({
      success: true,
      message: 'مربی با موفقیت خریداری شد',
      coach: user.coach,
      balance: paymentType === 'coins' ? user.coins : user.banknotes
    });
  } catch (error) {
    console.error('خطا در خریدی مربی:', error);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// دریافت تیم جاری (بازیکنان و مربی)
app.get('/api/squad/my-squad', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    }

    res.json({
      success: true,
      squad: {
        teamName: user.teamName,
        coach: user.coach || null,
        players: user.players || []
      }
    });
  } catch (error) {
    console.error('خطا در دریافت تیم:', error);
    res.status(500).json({ success: false, message: 'خطای سرور' });
  }
});

// بازیکنان پایه با چهار فاکتور (سرعت، پاس/شوت، دفاع، قدرت بدنی) و مهارت‌های تفصیلی
function generateBasePlayers() {
  const positions = ['GK', 'DF', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'MF', 'FW', 'FW'];
  const names = ['دروازه\u200cبان پایه', 'مدافع چپ', 'مدافع وسط', 'مدافع راست', 'مدافع ذخیره', 'هافبک دفاعی', 'هافبک مرکزی', 'هافبک حمله', 'هافبک ذخیره', 'مهاجم', 'مهاجم دوم'];
  const players = [];

  for (let i = 0; i < 11; i++) {
    const pos = positions[i];
    const base = 55 + Math.floor(Math.random() * 12);
    const speed = pos === 'GK' ? 40 + Math.floor(Math.random() * 15) : 50 + Math.floor(Math.random() * 25);
    const shot = pos === 'FW' ? 55 + Math.floor(Math.random() * 25) : 45 + Math.floor(Math.random() * 20);
    const pass = 48 + Math.floor(Math.random() * 25);
    const defense = pos === 'DF' ? 55 + Math.floor(Math.random() * 22) : 40 + Math.floor(Math.random() * 20);
    const dribble = 45 + Math.floor(Math.random() * 25);
    const physical = 50 + Math.floor(Math.random() * 20);
    const stamina = 55 + Math.floor(Math.random() * 20);
    const clamp = (n) => Math.min(99, Math.max(1, n));

    players.push({
      name: names[i] || `بازیکن ${i + 1}`,
      age: 20 + Math.floor(Math.random() * 8),
      overall: base,
      position: pos,
      skills: {
        speed: clamp(speed),
        shot: clamp(shot),
        pass: clamp(pass),
        stamina: clamp(stamina),
        defense: clamp(defense),
        dribble: clamp(dribble),
        physical: clamp(physical)
      },
      contract: {
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        originalCost: 2000 + Math.floor(Math.random() * 2000),
        isBasePlayer: true
      },
      isInjured: false
    });
  }
  return players;
}

// احراز هویت واقعی
app.use('/api/auth', authRoutes);
app.use('/api/upload', require('./routes/upload'));

// امکانات و کمپ جوانان (واقعی)
app.use('/api/facilities', require('./routes/facilities'));
app.use('/api/youth-camp', require('./routes/youthCamp'));

// پرداخت‌ها: پکیج‌ها، ایجاد درخواست، callback و تاریخچه تراکنش
app.use('/api/payment', require('./routes/payment'));

app.use('/api/purchase', require('./routes/purchase'));
app.use('/api/player', playerRoutes);

app.use('/api/coach', require('./routes/coach'));

// آفرهای ویژه (خرید گروهی با پول واقعی)
app.use('/api/offer', require('./routes/offer'));
// جوایز روزانه (چرخه ۱۰ روزه)
app.use('/api/rewards', require('./routes/dailyReward'));

// CORS headers for static files
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(uploadsRoot));

// جدول لیگ (امتیازات تیم‌های همان لیگ)
app.get('/api/league/standings', authMiddleware(), async (req, res) => {
  try {
    const leagueName = req.query.league || 'لیگ محلات دسته ۳';
    const users = await User.find({ 'league.currentLeague': leagueName })
      .select('teamName league teamPower')
      .sort({ 'league.points': -1, 'league.goalsFor': -1 })
      .limit(20)
      .lean();
    const standings = users.map((u, i) => ({
      rank: i + 1,
      team: u.teamName,
      played: u.league?.matchesPlayed || 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalDiff: (u.league?.goalsFor || 0) - (u.league?.goalsAgainst || 0),
      points: u.league?.points || 0
    }));
    res.json({ success: true, standings, league: leagueName });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// بازی‌های زنده
const MatchService = require('./services/MatchService');
app.get('/api/match/live', authMiddleware(), async (req, res) => {
  try {
    const matches = await MatchService.getLiveMatches();
    res.json({ success: true, matches });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/match/:id', authMiddleware(), async (req, res) => {
  try {
    const match = await Match.findById(req.params.id).lean();
    if (!match) return res.status(404).json({ success: false, message: 'بازی یافت نشد' });

    const homeTeam = await User.findById(match.homeTeam).select('squad teamName teamLogo').lean();
    const awayTeam = await User.findById(match.awayTeam).select('squad teamName teamLogo').lean();

    res.json({
      success: true,
      match,
      formations: {
        home: { squad: homeTeam?.squad, teamName: homeTeam?.teamName },
        away: { squad: awayTeam?.squad, teamName: awayTeam?.teamName }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// مسیری برای برنامه‌ریزی/شبیه‌سازی لیگ (مدیریت یا برای تست)
const { LeagueService } = require('./services/LeagueService');

// API دریافت بازی‌های هفته جاری
app.get('/api/league/week-matches', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const leagueName = LeagueService.normalizeLeagueName(user.league?.currentLeague);
    const week = await LeagueService.getCurrentWeek(leagueName);

    await LeagueService.ensureCurrentWeekFixtures(leagueName);

    const weekMatches = await Match.find({
      league: leagueName,
      matchType: 'league',
      week: week
    }).sort({ startTime: 1 }).lean();

    const cupMatches = await Match.find({
      matchType: 'cup',
      isFinished: false,
      $or: [{ homeTeam: userId }, { awayTeam: userId }]
    }).sort({ startTime: 1 }).lean();

    const allCupLive = await Match.find({
      matchType: 'cup',
      isFinished: false,
      startTime: { $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    }).sort({ startTime: 1 }).limit(20).lean();

    const previousMatches = await Match.find({
      league: leagueName,
      matchType: 'league',
      week: { $lt: week },
      isFinished: true
    }).sort({ week: -1 }).limit(10).lean();

    const mapMatch = (m) => ({
      _id: m._id,
      homeTeamName: m.homeTeamName,
      awayTeamName: m.awayTeamName,
      homeTeamLogo: m.homeTeamLogo,
      awayTeamLogo: m.awayTeamLogo,
      score: m.score,
      events: m.events,
      isFinished: m.isFinished,
      matchTime: m.matchTime,
      startTime: m.startTime,
      matchType: m.matchType || 'league',
      league: m.league,
      cupRound: m.cupRound,
      ballPosition: m.ballPosition,
      possession: m.possession,
      simulationStarted: m.simulationStarted
    });

    res.json({
      success: true,
      league: leagueName,
      week,
      currentWeekMatches: weekMatches.map(mapMatch),
      cupMatches: [...cupMatches, ...allCupLive.filter(m =>
        !cupMatches.find(c => c._id.toString() === m._id.toString())
      )].map(mapMatch),
      previousMatches: previousMatches.map(m => ({
        _id: m._id,
        homeTeamName: m.homeTeamName,
        awayTeamName: m.awayTeamName,
        score: m.score,
        events: m.events,
        isFinished: m.isFinished,
        week: m.week
      }))
    });
  } catch (error) {
    console.error('Error getting week matches:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت بازی‌ها' });
  }
});

// API ایجاد مسابقات هفته
app.post('/api/league/generate-week', authMiddleware(['admin']), async (req, res) => {
  try {
    const { leagueName, week } = req.body;
    const targetLeague = leagueName || 'لیگ محلات دسته 3';
    const targetWeek = week || LeagueService.getCurrentWeek(targetLeague);

    const fixtures = await LeagueService.generateWeekFixtures(targetLeague, targetWeek);

    res.json({
      success: true,
      message: `${fixtures.length} بازی برای هفته ${targetWeek} ایجاد شد`,
      fixturesCount: fixtures.length,
      week: targetWeek
    });
  } catch (error) {
    console.error('Error generating week fixtures:', error);
    res.status(500).json({ success: false, message: 'خطا در ایجاد مسابقات' });
  }
});

app.post('/api/league/schedule', authMiddleware(['admin']), async (req, res) => {
  try {
    const leagueName = req.body.league || null;
    if (leagueName) {
      await LeagueService.simulateLeague(leagueName);
    } else {
      await LeagueService.simulateLeagueMatches();
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// خرید بازیکن از فروشگاه (سکه)
app.post('/api/shop/buy-player', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const price = 3000 + Math.floor(Math.random() * 2000);
    const positions = ['GK', 'DF', 'MF', 'FW'];
    const position = positions[Math.floor(Math.random() * positions.length)];
    const overall = 58 + Math.floor(Math.random() * 15);
    const base = 50;
    const newPlayer = {
      _id: new mongoose.Types.ObjectId(),
      name: `بازیکن جدید ${Date.now()}`,
      age: 19 + Math.floor(Math.random() * 10),
      overall,
      position,
      skills: {
        speed: base, shot: base, pass: base, stamina: base,
        defense: base, dribble: base, physical: base
      },
      contract: {
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        originalCost: price,
        isBasePlayer: false
      },
      isInjured: false
    };

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        coins: { $gte: price },
        $expr: { $lt: [{ $size: { $ifNull: ['$players', []] } }, 22] }
      },
      {
        $inc: { coins: -price },
        $push: { players: newPlayer }
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      const latest = await User.findById(userId);
      if (!latest) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
      if ((latest.players || []).length >= 22) {
        return res.status(400).json({ success: false, message: 'تیم کامل است (حداکثر ۲۲ بازیکن)' });
      }
      if ((Number(latest.coins) || 0) < price) {
        return res.status(400).json({ success: false, message: `سکه کافی نیست. نیاز: ${price}` });
      }
      return res.status(409).json({ success: false, message: 'خرید هم‌زمان تغییر کرده؛ دوباره تلاش کنید' });
    }

    const playerAverage = updatedUser.players.reduce((sum, player) => sum + (Number(player.overall) || 0), 0) / updatedUser.players.length;
    updatedUser.teamPower = Math.round(playerAverage);
    await updatedUser.save();

    if (io) {
      io.to(`user:${updatedUser._id.toString()}`).emit('user:update', {
        coins: updatedUser.coins,
        teamPower: updatedUser.teamPower,
        playersCount: updatedUser.players.length
      });
    }
    return res.json({
      success: true,
      player: updatedUser.players[updatedUser.players.length - 1],
      coins: updatedUser.coins,
      message: 'بازیکن با موفقیت خریداری شد'
    });
  } catch (err) {
    console.error('Shop player purchase error:', err);
    return res.status(500).json({ success: false, message: 'خطا در خرید بازیکن' });
  }
});;

// تمرین: افزایش مهارت بازیکنان
app.post('/api/training/apply', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { playerIds, trainingType } = req.body;
    const allowedTrainingTypes = ['speed', 'dribble', 'shot', 'pass', 'defense', 'physical'];
    if (!Array.isArray(playerIds) || playerIds.length === 0 || playerIds.length > 22 ||
        !allowedTrainingTypes.includes(trainingType)) {
      return res.status(400).json({ success: false, message: 'فهرست بازیکنان یا نوع تمرین معتبر نیست' });
    }
    const uniquePlayerIds = [...new Set(playerIds.map((id) => String(id)))];
    const skillKey = trainingType;
    const user = await User.findById(userId);
    if (!user || !user.players) return res.status(404).json({ success: false, message: 'کاربر یا بازیکنان یافت نشد' });
    let updated = 0;
    for (const pid of uniquePlayerIds) {
      const p = user.players.id(pid);
      if (p && p.skills && typeof p.skills[skillKey] === 'number') {
        p.skills[skillKey] = Math.min(99, p.skills[skillKey] + 1 + Math.floor(Math.random() * 2));
        p.overall = Math.round((p.skills.speed + p.skills.shot + p.skills.pass + p.skills.stamina + p.skills.defense + p.skills.dribble + p.skills.physical) / 7);
        updated++;
      }
    }
    await user.save();
    if (io) io.to(`user:${user._id.toString()}`).emit('user:update', { teamPower: user.teamPower });
    res.json({ success: true, message: `${updated} بازیکن به‌روز شد`, teamPower: user.teamPower });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== راه‌اندازی ====================
(async () => {
  try {
    const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017/football-web';
    await mongoose.connect(mongoUrl);
    console.log('✅ MongoDB connected successfully');
    
    MatchSocket.initialize(io);
    
    const PORT = process.env.PORT || 5003;
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('خطا در اتصال یا استارت سرور:', error.message);
    process.exit(1);
  }
})();