const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const mongoose = require('mongoose');
const fs = require('fs');

const authMiddleware = require('../Middleware/auth');
const Player = require('../models/Player');

// اطمینان از وجود پوشه uploads
const uploadsDir = path.join(__dirname, '../uploads/players');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// تنظیم multer برای ذخیره فایل‌ها
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('فقط تصاویر JPG، PNG یا WebP مجاز هستند'));
    }
    callback(null, true);
  }
});

/* ===============================
   اضافه کردن بازیکن توسط ادمین
================================= */

router.post('/add', authMiddleware(['admin']), upload.array('images', 3), async (req, res) => {
  try {
    const {
      name,
      position,
      skills,
      priceCoin,
      priceCash
    } = req.body;

    const files = Array.isArray(req.files) ? req.files : [];
    const imagePaths = files.map(file => file.filename);

    if (!name || !position) {
      return res.status(400).json({ success: false, message: 'نام و پست بازیکن الزامی است' });
    }
    if (imagePaths.length === 0) {
      return res.status(400).json({ success: false, message: 'حداقل یک عکس برای بازیکن الزامی است' });
    }

    let parsedSkills = {};
    try {
      parsedSkills = skills ? JSON.parse(skills) : {};
    } catch (parseErr) {
      console.error('Failed to parse skills JSON:', parseErr);
      return res.status(400).json({ success: false, message: 'فرمت مهارت‌ها نامعتبر است' });
    }

    const newPlayer = new Player({
      name,
      position,
      skills: parsedSkills,
      priceCoin: priceCoin !== undefined && priceCoin !== '' ? Number(priceCoin) : null,
      priceCash: priceCash !== undefined && priceCash !== '' ? Number(priceCash) : null,
      images: imagePaths
    });

    await newPlayer.save();

    const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 5003}`;
    res.json({
      success: true,
      message: 'بازیکن با موفقیت ذخیره شد',
      player: {
        ...newPlayer.toObject(),
        imageUrl: `${baseUrl}/uploads/players/${imagePaths[0]}`
      }
    });

  } catch (error) {
    console.error('Error in /api/player/add:', {
      message: error?.message,
      stack: error?.stack,
      body: req.body,
      filesCount: req.files?.length || 0
    });
    res.status(500).json({
      success: false,
      message: 'خطا در ذخیره بازیکن: ' + (error?.message || 'خطای نامعلوم'),
      error: error?.message
    });
  }
});

/* ===============================
   گرفتن لیست بازیکنان فروشگاه
================================= */

router.get('/', async (req, res) => {
  try {
    const players = await Player.find().sort({ createdAt: -1 });
    const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 5003}`;

    const playersWithImages = players.map(p => {
      const obj = p.toObject ? p.toObject() : p;
      let imageUrl = null;
      if (obj.images && obj.images.length > 0) {
        const img = obj.images[0];
        if (img.startsWith('http://') || img.startsWith('https://')) {
          imageUrl = img;
        } else if (img.startsWith('/uploads/')) {
          imageUrl = `${baseUrl}${img}`;
        } else {
          imageUrl = `${baseUrl}/uploads/players/${img}`;
        }
      }
      return { ...obj, imageUrl };
    });

    res.json({
      success: true,
      players: playersWithImages
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت بازیکنان'
    });
  }
});

module.exports = router;