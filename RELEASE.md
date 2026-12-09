# 🚀 راهنمای Release

این فایل شامل دستورالعمل‌های کامل برای آماده‌سازی و انتشار پروژه است.

## ✅ چک‌لیست قبل از Release

### 1. بررسی کدها
- [ ] همه فایل‌ها به CommonJS تبدیل شده‌اند
- [ ] خطاهای linting برطرف شده‌اند
- [ ] تست‌های واحد اجرا شده‌اند
- [ ] کدهای comment شده و debug حذف شده‌اند

### 2. تنظیمات Environment
- [ ] فایل `.env.example` ایجاد شده
- [ ] متغیرهای محیطی برای production تنظیم شده
- [ ] JWT_SECRET قوی تنظیم شده
- [ ] MongoDB URL صحیح است

### 3. Build و Test
- [ ] React app build شده (`npm run build`)
- [ ] سرور بدون خطا اجرا می‌شود
- [ ] API endpoints تست شده‌اند
- [ ] Frontend routes کار می‌کنند

### 4. امنیت
- [ ] `.env` در `.gitignore` است
- [ ] اطلاعات حساس hardcode نشده‌اند
- [ ] CORS به درستی تنظیم شده
- [ ] Helmet برای امنیت فعال است

## 📦 مراحل Release

### مرحله 1: نصب وابستگی‌ها

```bash
# نصب وابستگی‌های کل پروژه
npm run install:all

# یا به صورت جداگانه:
cd client && npm install
cd ../server && npm install
```

### مرحله 2: تنظیم Environment

```bash
cd server
cp .env.example .env
# سپس فایل .env را ویرایش کنید
```

### مرحله 3: Build

```bash
# Build کردن React app
npm run build

# یا:
cd client && npm run build
```

### مرحله 4: تست محلی

```bash
# اجرای سرور
cd server
npm start

# بررسی در مرورگر
# http://localhost:5000
```

### مرحله 5: Deployment

#### استفاده از PM2

```bash
npm install -g pm2
cd server
pm2 start app.js --name football-web
pm2 save
pm2 startup
```

#### استفاده از Docker (اختیاری)

```bash
docker build -t football-web .
docker run -p 5000:5000 football-web
```

## 🔍 بررسی نهایی

### تست API

```bash
# Health check
curl http://localhost:5000/health

# Test login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

### تست Frontend

1. باز کردن `http://localhost:5000`
2. بررسی صفحات مختلف
3. تست ثبت‌نام و ورود
4. تست API calls

## 📝 Notes

- قبل از release، حتماً MongoDB را راه‌اندازی کنید
- برای production، از HTTPS استفاده کنید
- Rate limiting را برای API اضافه کنید
- Logging را برای monitoring تنظیم کنید

## 🧪 تست جریان احراز هویت و SlamHeader

بعد از تغییرات لاگین/ثبت‌نام و هدر:

1. **سرور را اجرا کن:** `cd server && npm start` (پورت 5003)
2. **کلاینت را اجرا کن:** `cd client && npm start` (پورت 3000)
3. **تست از ترمینال (اختیاری):**
   ```bash
   ./test-auth-flow.sh
   ```
4. **تست در مرورگر:**
   - برو به `http://localhost:3000/register`
   - ثبت‌نام کن (نام، ایمیل، رمز)
   - بعد از ثبت‌نام باید به `/profile` بروی و در **SlamHeader** ببینی:
     - نام تیم، سکه، اسکناس، قدرت تیم
     - **سلام، [نام کاربر]**
   - اگر لاگ اوت کردی، از `/login` وارد شو؛ همان اطلاعات و سلام باید نمایش داده شود.

## 🎉 پس از Release

- [ ] Monitoring setup شده
- [ ] Backup strategy تعریف شده
- [ ] Documentation به‌روز شده
- [ ] Version number به‌روز شده

---

**موفق باشید! 🚀**



