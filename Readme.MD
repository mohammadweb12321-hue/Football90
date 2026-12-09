# ⚽ Football Manager Web Application

یک اپلیکیشن کامل مدیریت فوتبال با React و Node.js

## 📋 فهرست مطالب

- [ویژگی‌ها](#ویژگی‌ها)
- [پیش‌نیازها](#پیش‌نیازها)
- [نصب و راه‌اندازی](#نصب-و-راه‌اندازی)
- [ساختار پروژه](#ساختار-پروژه)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [مشکلات رایج](#مشکلات-رایج)

## ✨ ویژگی‌ها

### Frontend (React)
- ✅ رابط کاربری مدرن و واکنش‌گرا
- ✅ مدیریت کاربران (ثبت‌نام، ورود، پروفایل)
- ✅ سیستم مدیریت تیم و بازیکنان
- ✅ سیستم خرید و فروش
- ✅ سیستم پرداخت (زرین‌پال)
- ✅ داشبورد ادمین
- ✅ صفحات مختلف: لیگ، حذفی، تمرین، استادیوم و...

### Backend (Node.js/Express)
- ✅ RESTful API کامل
- ✅ احراز هویت با JWT
- ✅ اتصال به MongoDB
- ✅ سیستم مدیریت امکانات (Facilities)
- ✅ سیستم کمپ جوانان (Youth Camp)
- ✅ سیستم تولید سکه خودکار
- ✅ Socket.io برای ارتباطات Real-time
- ✅ Job Scheduling با Cron
- ✅ آپلود و پردازش تصاویر

## 🛠️ پیش‌نیازها

- **Node.js** (نسخه 14 یا بالاتر)
- **npm** یا **yarn**
- **MongoDB** (محلی یا Atlas)
- **Git**

## 🚀 نصب و راه‌اندازی

### 1. کلون کردن پروژه

```bash
git clone <repository-url>
cd FootBallWeb
```

### 2. نصب وابستگی‌های کلاینت

```bash
cd client
npm install
```

### 3. نصب وابستگی‌های سرور

```bash
cd ../server
npm install
```

### 4. تنظیم متغیرهای محیطی

فایل `.env` را در پوشه `server` ایجاد کنید:

```bash
cd server
cp .env.example .env
```

سپس مقادیر را تنظیم کنید:

```env
PORT=5000
NODE_ENV=development
MONGO_URL=mongodb://localhost:27017/football-web
JWT_SECRET=your-super-secret-jwt-key
CLIENT_URL=http://localhost:3000
```

### 5. Build کردن اپلیکیشن React

```bash
cd ../client
npm run build
```

### 6. راه‌اندازی سرور

```bash
cd ../server
npm start
```

سرور روی `http://localhost:5000` اجرا می‌شود.

## 📁 ساختار پروژه

```
FootBallWeb/
├── client/                 # Frontend (React)
│   ├── src/
│   │   ├── components/    # کامپوننت‌های React
│   │   ├── pages/         # صفحات اصلی
│   │   ├── services/      # سرویس‌های API
│   │   └── styles/         # فایل‌های CSS
│   ├── public/            # فایل‌های استاتیک
│   └── build/             # فایل‌های build شده
│
├── server/                # Backend (Node.js/Express)
│   ├── config/            # تنظیمات (DB, Constants)
│   ├── controllers/       # کنترلرهای API
│   ├── models/            # مدل‌های MongoDB
│   ├── routes/            # Route های API
│   ├── services/          # سرویس‌های منطقی
│   ├── Middleware/        # میدلورها
│   ├── jobs/              # Job های زمان‌بندی شده
│   ├── sockets/           # Socket.io handlers
│   └── app.js             # فایل اصلی سرور
│
└── README.md              # این فایل
```

## 📡 API Documentation

### Authentication

#### ثبت‌نام
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "user123",
  "email": "user@example.com",
  "password": "password123",
  "role": "user"
}
```

#### ورود
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### دریافت پروفایل
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

### Facilities

#### دریافت وضعیت امکانات
```http
GET /api/facilities
Authorization: Bearer <token>
```

#### برداشت سکه
```http
POST /api/facilities/collect/:facilityType
Authorization: Bearer <token>
```

#### ارتقاء امکانات
```http
POST /api/facilities/upgrade/:facilityType
Authorization: Bearer <token>
```

### Youth Camp

#### دریافت اطلاعات کمپ
```http
GET /api/youth-camp/info
Authorization: Bearer <token>
```

#### جذب بازیکن
```http
POST /api/youth-camp/recruit
Authorization: Bearer <token>
```

#### اخراج بازیکن
```http
DELETE /api/youth-camp/fire/:playerId
Authorization: Bearer <token>
```

### Upload

#### آپلود آواتار
```http
POST /api/upload/upload-avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

avatar: <file>
```

## 🚢 Deployment

### Production Build

1. Build کردن کلاینت:
```bash
cd client
npm run build
```

2. تنظیم متغیرهای محیطی برای production:
```env
NODE_ENV=production
MONGO_URL=your-production-mongodb-url
JWT_SECRET=your-production-secret
CLIENT_URL=https://your-domain.com
```

3. اجرای سرور:
```bash
cd server
npm start
```

### استفاده از PM2

```bash
npm install -g pm2
pm2 start server/app.js --name football-web
pm2 save
pm2 startup
```

### Docker (اختیاری)

می‌توانید از Docker برای deployment استفاده کنید. فایل `Dockerfile` را در ریشه پروژه ایجاد کنید.

## 🐛 مشکلات رایج

### مشکل: MongoDB اتصال برقرار نمی‌کند

**راه‌حل:**
- مطمئن شوید MongoDB در حال اجرا است
- URL اتصال را در `.env` بررسی کنید
- برای MongoDB Atlas، IP خود را در Whitelist اضافه کنید

### مشکل: Build React کار نمی‌کند

**راه‌حل:**
```bash
cd client
rm -rf node_modules package-lock.json
npm install
npm run build
```

### مشکل: خطای CORS

**راه‌حل:**
- `CLIENT_URL` را در `.env` تنظیم کنید
- مطمئن شوید که سرور و کلاینت روی پورت‌های درست اجرا می‌شوند

### مشکل: توکن JWT نامعتبر

**راه‌حل:**
- `JWT_SECRET` را در `.env` تنظیم کنید
- توکن را از localStorage پاک کنید و دوباره وارد شوید

## 📝 Scripts مفید

### سرور
```bash
npm start          # اجرای سرور
npm run build-client # Build خودکار کلاینت
```

### کلاینت
```bash
npm start          # اجرای در حالت development
npm run build      # Build برای production
npm test           # اجرای تست‌ها
```

## 🤝 مشارکت

برای مشارکت در پروژه:
1. Fork کنید
2. Branch جدید ایجاد کنید (`git checkout -b feature/AmazingFeature`)
3. Commit کنید (`git commit -m 'Add some AmazingFeature'`)
4. Push کنید (`git push origin feature/AmazingFeature`)
5. Pull Request باز کنید

## 📄 لایسنس

این پروژه تحت لایسنس ISC است.

## 👥 نویسندگان

- تیم توسعه Football Manager Web

## 🙏 تشکر

از تمام کسانی که در توسعه این پروژه مشارکت کرده‌اند، تشکر می‌کنیم.

---

**نکته:** برای اطلاعات بیشتر، فایل `راهنما.md` را مطالعه کنید.
