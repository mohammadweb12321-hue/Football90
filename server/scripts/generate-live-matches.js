const mongoose = require('mongoose');
const path = require('path');

// بارگذاری .env از پوشه server
const envPath = path.join(__dirname, '..', '.env');
require('dotenv').config({ path: envPath });

const User = require('../models/user');
const Match = require('../models/Match');

const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL) {
  console.error('❌ MONGO_URL در .env یافت نشد');
  console.log('لطفاً server/.env را بررسی کنید');
  process.exit(1);
}

async function generateLiveMatches() {
  try {
    if (mongoose.connection.readyState >= 1) {
      await mongoose.disconnect();
    }
    
    await mongoose.connect(MONGO_URL);
    console.log('✅ متصل به MongoDB');
    console.log('📧 URL:', MONGO_URL.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@'));

    const teams = await User.find({
      teamName: { $exists: true, $ne: '', $ne: null }
    }).limit(10).lean();

    console.log(`📋 ${teams.length} تیم یافت شد`);
    teams.forEach(t => console.log(`   - ${t.teamName} | لیگ: ${t.league?.currentLeague || 'بدون لیگ'}`));

    if (teams.length < 2) {
      console.log('❌ حداقل ۲ تیم نیاز است');
      process.exit(1);
    }

    // استفاده از لیگ اولین تیم
    const leagueName = teams[0].league?.currentLeague || 'لیگ محلات دسته 3';
    console.log(`🏆 لیگ انتخابی: ${leagueName}`);

    // فیلتر تیم‌های این لیگ
    const leagueTeams = teams.filter(t => t.league?.currentLeague === leagueName);
    if (leagueTeams.length < 2) {
      console.log(`❌ فقط ${leagueTeams.length} تیم در این لیگ وجود دارد`);
      process.exit(1);
    }

    await Match.deleteMany({ league: leagueName, week: 1 });
    console.log('🗑️ بازی‌های قبلی هفته ۱ پاک شد');

    const fixtures = [];
    for (let i = 0; i < leagueTeams.length; i++) {
      for (let j = i + 1; j < leagueTeams.length; j++) {
        fixtures.push({
          homeTeam: leagueTeams[i]._id,
          awayTeam: leagueTeams[j]._id,
          homeTeamName: leagueTeams[i].teamName,
          awayTeamName: leagueTeams[j].teamName,
          homeTeamLogo: leagueTeams[i].teamLogo,
          awayTeamLogo: leagueTeams[j].teamLogo
        });
        fixtures.push({
          homeTeam: leagueTeams[j]._id,
          awayTeam: leagueTeams[i]._id,
          homeTeamName: leagueTeams[j].teamName,
          awayTeamName: leagueTeams[i].teamName,
          homeTeamLogo: leagueTeams[j].teamLogo,
          awayTeamLogo: leagueTeams[i].teamLogo
        });
      }
    }

    console.log(`📅 ${fixtures.length} بازی ایجاد می‌شود\n`);

    const now = Date.now();

    for (let i = 0; i < fixtures.length; i++) {
      const fixture = fixtures[i];
      const delay = i === 0 ? 1000 : i * 5000;
      const startTime = new Date(now + delay);

      const match = new Match({
        homeTeam: fixture.homeTeam,
        awayTeam: fixture.awayTeam,
        homeTeamName: fixture.homeTeamName,
        awayTeamName: fixture.awayTeamName,
        homeTeamLogo: fixture.homeTeamLogo,
        awayTeamLogo: fixture.awayTeamLogo,
        stadium: `${fixture.homeTeamName} Stadium`,
        league: leagueName,
        week: 1,
        startTime: startTime
      });

      await match.save();
      console.log(`⚽ ${i + 1}. ${fixture.homeTeamName} vs ${fixture.awayTeamName}`);
      console.log(`   شروع: ${startTime.toLocaleTimeString('fa-IR')}`);

      setTimeout(async () => {
        try {
          const MatchService = require('../services/MatchService');
          console.log(`   🚀 شروع شبیه‌سازی...`);
          MatchService.simulateMatch(match._id);
        } catch (err) {
          console.error(`   ❌ ${err.message}`);
        }
      }, delay);
    }

    console.log('\n🎉 همه بازی‌ها ایجاد شدند!');
    console.log('📌 صفحه weektable2.js را در مرورگر باز کنید');
    console.log('💡 یا: curl http://localhost:5003/api/match/live -H "Authorization: Bearer YOUR_TOKEN"');

    setTimeout(async () => {
      await mongoose.disconnect();
      process.exit(0);
    }, 120000);

  } catch (error) {
    console.error('❌ خطا:', error.message);
    console.error(error);
    process.exit(1);
  }
}

generateLiveMatches();
