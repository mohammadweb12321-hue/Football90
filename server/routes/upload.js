const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');

const router = express.Router();
const uploadsDir = path.join(__dirname, '../uploads/team-logos');
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return callback(new Error('فرمت تصویر باید JPG، PNG یا WebP باشد'));
    }
    callback(null, true);
  }
});

router.post('/logo', authMiddleware(), upload.single('logo'), async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'تصویر لوگو ارسال نشده است' });
    }

    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const fileName = `${user._id}-${crypto.randomUUID()}.webp`;
    const filePath = path.join(uploadsDir, fileName);
    await sharp(req.file.buffer)
      .rotate()
      .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(filePath);

    const relativePath = `/uploads/team-logos/${fileName}`;
    const baseUrl = (process.env.API_URL || `${req.protocol}://${req.get('host')}`).replace(/\/api\/?$/, '').replace(/\/$/, '');
    const url = `${baseUrl}${relativePath}`;

    user.teamLogo = url;
    await user.save();

    return res.json({ success: true, url, path: relativePath });
  } catch (error) {
    console.error('Team logo upload error:', error);
    return res.status(400).json({ success: false, message: 'آپلود لوگو انجام نشد' });
  }
});

module.exports = router;
