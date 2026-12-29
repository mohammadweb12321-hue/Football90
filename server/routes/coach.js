const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Coach = require('../models/Coach');
const authMiddleware = require('../Middleware/auth');

// اطمینان از وجود پوشه uploads
const uploadsDir = path.join(__dirname, '../uploads/coaches');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// تنظیم multer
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
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('فقط تصاویر JPG، PNG یا WebP مجاز هستند'));
    }
    callback(null, true);
  }
});

// اضافه کردن مربی
router.post('/add', authMiddleware(['admin']), upload.single('image'), async (req, res) => {
  try {
    const {
      groupTraining,
      individualTraining,
      formations,
      priceCoin,
      priceCash
    } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'عکس مربی الزامی است' });
    }

    const imagePath = `/uploads/coaches/${req.file.filename}`;
    const newCoach = new Coach({
      image: imagePath,
      groupTraining: groupTraining !== undefined && groupTraining !== '' ? Number(groupTraining) : 0,
      individualTraining: individualTraining !== undefined && individualTraining !== '' ? Number(individualTraining) : 0,
      formations: formations !== undefined && formations !== '' ? Number(formations) : 0,
      priceCoin: priceCoin !== undefined && priceCoin !== '' ? Number(priceCoin) : null,
      priceCash: priceCash !== undefined && priceCash !== '' ? Number(priceCash) : null
    });

    await newCoach.save();

    const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 5003}`;
    res.json({
      success: true,
      message: 'مربی با موفقیت ذخیره شد',
      coach: {
        ...newCoach.toObject(),
        imageUrl: `${baseUrl}${imagePath}`
      }
    });

  } catch (err) {
    console.error('Error in /api/coach/add:', {
      message: err?.message,
      stack: err?.stack,
      body: req.body,
      hasFile: !!req.file
    });
    res.status(500).json({
      success: false,
      message: 'خطا در ذخیره مربی: ' + (err?.message || 'خطای نامعلوم'),
      error: err?.message
    });
  }
});

/* ===============================
   گرفتن لیست مربیان فروشگاه
================================= */
router.get('/', async (req, res) => {
  try {
    const coaches = await Coach.find().sort({ createdAt: -1 });
    const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 5003}`;
    const coachesWithImages = coaches.map(c => {
      const obj = c.toObject ? c.toObject() : c;
      let imageUrl = null;
      if (obj.image) {
        if (obj.image.startsWith('http')) imageUrl = obj.image;
        else if (obj.image.startsWith('/uploads/')) imageUrl = `${baseUrl}${obj.image}`;
        else imageUrl = `${baseUrl}/uploads/coaches/${obj.image}`;
      }
      return { ...obj, imageUrl };
    });
    res.json({ success: true, coaches: coachesWithImages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'خطا در دریافت مربیان' });
  }
});

module.exports = router;