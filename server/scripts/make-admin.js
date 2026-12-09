
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const User = require('../models/user');

async function makeAdmin(username, password) {
  try {
    // اتصال به دیتابیس فقط از طریق متغیرهای محیطی
    const mongoUrl = process.env.MONGO_URL || process.env.MONGODB_URI;

    if (!mongoUrl) {
      throw new Error(
        'MONGO_URL or MONGODB_URI must be set in the .env file'
      );
    }

    await mongoose.connect(mongoUrl);
    console.log('✅ متصل به دیتابیس');

    // یافتن کاربر
    const user = await User.findOne({ username });

    if (!user) {
      console.log(`❌ کاربر "${username}" یافت نشد`);
      console.log('💡 لیست کاربران موجود:');

      const allUsers = await User.find().select('username email role');

      allUsers.forEach((u) => {
        console.log(`   - ${u.username} (${u.email}) [${u.role}]`);
      });

      return;
    }

    console.log('\n📋 اطلاعات کاربر فعلی:');
    console.log(`   نام کاربری: ${user.username}`);
    console.log(`   ایمیل: ${user.email}`);
    console.log(`   نقش فعلی: ${user.role}`);

    if (user.role === 'admin') {
      console.log('\n⚠️ این کاربر قبلاً ادمین است!');
      return;
    }

    // تنظیم پسورد جدید در صورت دریافت
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      user.password = hashedPassword;
      console.log('\n✅ پسورد جدید تنظیم شد');
    } else {
      console.log('\n⚠️ پسورد جدید تنظیم نشد');
    }

    // ادمین کردن کاربر
    user.role = 'admin';
    await user.save();

    console.log(`\n🎉 کاربر "${user.username}" با موفقیت ادمین شد!`);
    console.log(`   نقش جدید: ${user.role}`);
  } catch (err) {
    console.error('❌ خطا:', err.message);
    process.exitCode = 1;
  } finally {
    // بستن اتصال دیتابیس
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

// دریافت ورودی از خط فرمان
const args = process.argv.slice(2);
const username = args[0];
const password = args[1];

if (!username) {
  console.log('💡 نحوه استفاده:');
  console.log('   node scripts/make-admin.js <username>');
  console.log('   node scripts/make-admin.js <username> <password>');
  console.log('\n📝 مثال:');
  console.log('   node scripts/make-admin.js ali');
  console.log('   node scripts/make-admin.js ali mypassword123');
  process.exit(1);
}

makeAdmin(username, password);
