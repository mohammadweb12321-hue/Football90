const express = require('express');
const { connectDB } = require('./config/db');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middlewareها
app.use(cors());
app.use(express.json());

// روت‌ها
app.use('/api/auth', require('./routes/auth'));
app.use('/api/upload', require('./routes/upload'));

// Mount commonly used API routes so either server entrypoint works
// (some environments run server.js while others run app.js)
try {
  app.use('/api/cup', require('./routes/cup'));
} catch (e) {
  console.warn('cup routes not available to mount in server.js:', e.message);
}
try {
  app.use('/api/purchase', require('./routes/purchase'));
} catch (e) {
  console.warn('purchase routes not available to mount in server.js:', e.message);
}
try {
  app.use('/api/squad', require('./routes/squad'));
} catch (e) {
  console.warn('squad routes not available to mount in server.js:', e.message);
}

// سرو کردن فایل‌های استاتیک (مثلاً تصاویر آپلود شده)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/status', (req, res) => {
    res.json({ status: 'Running' });
  });

// راه‌اندازی سرور بعد از اتصال به دیتابیس
(async () => {
  try {
    await connectDB();
    
    // تعیین پورت و شروع سرور
    const PORT = process.env.PORT || 5003;
    app.listen(PORT, () => {
      console.log(`✅ Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ خطا در اتصال به دیتابیس:', error);
    process.exit(1);
  }
})();
