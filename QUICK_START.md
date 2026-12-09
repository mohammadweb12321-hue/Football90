# ⚡ راهنمای سریع شروع

## 🚀 شروع سریع (3 مرحله)

### 1️⃣ نصب
```bash
npm run install:all
```

### 2️⃣ تنظیمات
```bash
cd server
cp .env.example .env
# فایل .env را ویرایش کنید
```

### 3️⃣ Build و اجرا
```bash
npm run build
cd server
npm start
```

✅ اپلیکیشن روی `http://localhost:5000` در دسترس است!

---

## 📋 دستورات کامل

### نصب وابستگی‌ها
```bash
# همه
npm run install:all

# یا جداگانه
cd client && npm install
cd ../server && npm install
```

### Build
```bash
npm run build
# یا
cd client && npm run build
```

### اجرا
```bash
# سرور
cd server && npm start

# کلاینت (development)
cd client && npm start
```

---

## 🔧 تنظیمات اولیه

فایل `server/.env` را ایجاد کنید:

```env
PORT=5000
MONGO_URL=mongodb://localhost:27017/football-web
JWT_SECRET=your-secret-key-here
NODE_ENV=development
```

---

## ✅ بررسی

1. MongoDB در حال اجرا است؟
2. فایل `.env` تنظیم شده؟
3. Build انجام شده؟
4. سرور بدون خطا اجرا می‌شود؟

---

**مشکل دارید؟** فایل `README.md` را مطالعه کنید.



