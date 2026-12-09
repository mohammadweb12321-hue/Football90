const express = require('express');
const multer = require('multer');
const Team = require('../models/Team');
const User = require('../models/User');

const router = express.Router();

const storage = multer.diskStorage({
  destination: 'uploads/teams',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

router.post('/create', upload.single('logo'), async (req, res) => {
  try {
    const { name, league } = req.body;
    const user = await User.findById(req.user.id);

    const leagueCost = league === "division-1" ? 5000 : 2000;

    if (user.coins < leagueCost) {
      return res.status(400).json({ message: "سکه کافی نیست" });
    }

    user.coins -= leagueCost;

    const team = await Team.create({
      name,
      logo: req.file ? `/uploads/teams/${req.file.filename}` : null,
      owner: user._id,
      league
    });

    user.team = team._id;
    await user.save();

    res.json({ team });

  } catch (err) {
    res.status(500).json({ message: "خطا در ثبت تیم" });
  }
});

module.exports = router;