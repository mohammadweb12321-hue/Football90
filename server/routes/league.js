const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middleware/auth');
const User = require('../models/user');
const Match = require('../models/Match');
const { LEAGUE_DATA } = require('../config/constants');

// لیگ‌ها از پایین به بالا
const LEAGUES = [
  'لیگ محلات دسته 3',
  'لیگ محلات دسته 2',
  'لیگ محلات دسته 1',
  'لیگ استانی دسته 3',
  'لیگ استانی دسته 2',
  'لیگ استانی دسته 1',
  'لیگ برتر دسته 3',
  'لیگ برتر دسته 2',
  'لیگ برتر دسته 1',
  'لیگ ستارگان'
];

// دریافت جدول رتبه‌بندی لیگ فعلی کاربر
router.get('/standings', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const leagueName = user.league?.currentLeague || 'لیگ محلات دسته 3';

    const teams = await User.find({
      'league.currentLeague': leagueName,
      teamName: { $exists: true, $ne: '', $ne: null },
      players: { $exists: true, $not: { $size: 0 } }

    })
    .select('teamName league teamPower teamLogo')
    .sort({ 'league.points': -1, 'league.goalsFor': -1, 'league.goalsAgainst': 1 })
    .limit(20)
    .lean();

    const teamIds = teams.map((team) => team._id);
    const finishedMatches = teamIds.length
      ? await Match.find({
          matchType: 'league',
          league: leagueName,
          isFinished: true,
          $or: [
            { homeTeam: { $in: teamIds } },
            { awayTeam: { $in: teamIds } }
          ]
        }).select('homeTeam awayTeam score').lean()
      : [];

    const records = new Map(teamIds.map((id) => [id.toString(), { won: 0, drawn: 0, lost: 0 }]));
    for (const match of finishedMatches) {
      const homeId = match.homeTeam?.toString();
      const awayId = match.awayTeam?.toString();
      const home = records.get(homeId);
      const away = records.get(awayId);
      if (!home || !away) continue;

      const homeGoals = Number(match.score?.home) || 0;
      const awayGoals = Number(match.score?.away) || 0;
      if (homeGoals > awayGoals) {
        home.won += 1;
        away.lost += 1;
      } else if (homeGoals < awayGoals) {
        away.won += 1;
        home.lost += 1;
      } else {
        home.drawn += 1;
        away.drawn += 1;
      }
    }

    const standings = teams.map((team, index) => {
      const record = records.get(team._id.toString()) || { won: 0, drawn: 0, lost: 0 };
      const goalsFor = team.league?.goalsFor || 0;
      const goalsAgainst = team.league?.goalsAgainst || 0;
      return {
        rank: index + 1,
        team: team.teamName || team.username,
        played: team.league?.matchesPlayed || 0,
        ...record,
        goalsFor,
        goalsAgainst,
        goalDiff: goalsFor - goalsAgainst,
        points: team.league?.points || 0,
        teamLogo: team.teamLogo || null,
        teamPower: team.teamPower || 0,
        isCurrentUser: team._id.toString() === userId.toString()
      };
    });

    res.json({
      success: true,
      league: leagueName,
      standings,
      total: standings.length
    });
  } catch (error) {
    console.error('Error getting standings:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت جدول' });
  }
});

// دریافت بازی‌های لیگ (قبلی، بعدی، زنده)
router.get('/matches', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const leagueName = user.league?.currentLeague || 'لیگ محلات دسته 3';
    const teamName = user.teamName || user.username;

    // بازی‌های زنده و آینده
    const liveMatches = await Match.find({
      league: leagueName,
      isFinished: false
    }).sort({ startTime: 1 }).lean();

    // بازی‌های تمام شده
    const finishedMatches = await Match.find({
      league: leagueName,
      isFinished: true
    }).sort({ createdAt: -1 }).limit(20).lean();

    // پیدا کردن بازی‌های تیم کاربر
    const userMatches = liveMatches.filter(m =>
      m.homeTeamName === teamName || m.awayTeamName === teamName
    );

    const userFinishedMatches = finishedMatches.filter(m =>
      m.homeTeamName === teamName || m.awayTeamName === teamName
    );

    // بازی بعدی
    const nextMatch = userMatches.length > 0 ? userMatches[0] : null;

    // بازی قبلی
    const lastMatch = userFinishedMatches.length > 0 ? userFinishedMatches[0] : null;

    // فرمت بازی‌ها
    const formatMatch = (match) => ({
      _id: match._id,
      home: match.homeTeamName,
      away: match.awayTeamName,
      score: match.isFinished ? `${match.score.home} - ${match.score.away}` : 'VS',
      homeLogo: match.homeTeamLogo || null,
      awayLogo: match.awayTeamLogo || null,
      isFinished: match.isFinished,
      startTime: match.startTime,
      scoreHome: match.score?.home || 0,
      scoreAway: match.score?.away || 0,
      events: match.events || []
    });

    res.json({
      success: true,
      league: leagueName,
      nextMatch: nextMatch ? formatMatch(nextMatch) : null,
      lastMatch: lastMatch ? formatMatch(lastMatch) : null,
      liveMatches: liveMatches.filter(m => !m.isFinished).map(formatMatch),
      finishedMatches: finishedMatches.map(formatMatch)
    });
  } catch (error) {
    console.error('Error getting matches:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت بازی‌ها' });
  }
});

// دریافت اطلاعات کامل لیگ (جوایز، وضعیت)
router.get('/info', authMiddleware(), async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

    const leagueName = user.league?.currentLeague || 'لیگ محلات دسته 3';
    const leagueData = LEAGUE_DATA[leagueName] || {};
    const teamName = user.teamName || user.username;

    // محاسبه وضعیت کاربر در لیگ
    const teamsInLeague = await User.find({
      'league.currentLeague': leagueName,
      teamName: { $exists: true, $ne: '', $ne: null },
            players: { $exists: true, $not: { $size: 0 } }

    }).select('_id teamName league').lean();

    teamsInLeague.sort((a, b) =>
      (b.league?.points || 0) - (a.league?.points || 0) ||
      (b.league?.goalsFor || 0) - (a.league?.goalsFor || 0)
    );

    const userRank = teamsInLeague.findIndex(t => t._id.toString() === userId.toString()) + 1;
    const totalTeams = teamsInLeague.length;

    // جوایز بر اساس رتبه
    const prizes = [
      { rank: 1, coins: leagueData.coins || 1000, banknotes: leagueData.banknotes || 0, promotion: true },
      { rank: 2, coins: Math.floor((leagueData.coins || 1000) * 0.7), banknotes: Math.floor((leagueData.banknotes || 0) * 0.7), promotion: leagueName !== LEAGUES[LEAGUES.length - 1] },
      { rank: 3, coins: Math.floor((leagueData.coins || 1000) * 0.5), banknotes: Math.floor((leagueData.banknotes || 0) * 0.5), promotion: false },
      { rank: 4, coins: Math.floor((leagueData.coins || 1000) * 0.25), banknotes: Math.floor((leagueData.banknotes || 0) * 0.25), promotion: false }
    ];

    // وضعیت ثبت‌نام و پرداخت
    const registered = !!user.teamName && user.teamName !== '';
    const paid = registered;
    const matchPlayed = (user.league?.matchesPlayed || 0) > 0;
    const rewardsClaimed = false; // بعد از اهدای جوایز true می‌شود

    res.json({
      success: true,
      league: leagueName,
      userRank,
      totalTeams,
      userStats: {
        points: user.league?.points || 0,
        goalsFor: user.league?.goalsFor || 0,
        goalsAgainst: user.league?.goalsAgainst || 0,
        matchesPlayed: user.league?.matchesPlayed || 0
      },
      prizes,
      status: {
        registered,
        paid,
        matchPlayed,
        rewardsClaimed
      }
    });
  } catch (error) {
    console.error('Error getting league info:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت اطلاعات لیگ' });
  }
});

// مشاهده جزئیات یک بازی
router.get('/match/:id', authMiddleware(), async (req, res) => {
  try {
    const match = await Match.findById(req.params.id).lean();
    if (!match) return res.status(404).json({ success: false, message: 'بازی یافت نشد' });

    res.json({
      success: true,
      match: {
        _id: match._id,
        home: match.homeTeamName,
        away: match.awayTeamName,
        score: `${match.score.home} - ${match.score.away}`,
        isFinished: match.isFinished,
        league: match.league,
        startTime: match.startTime,
        events: match.events || [],
        stadium: match.stadium
      }
    });
  } catch (error) {
    console.error('Error getting match details:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت جزئیات بازی' });
  }
});

// شبیه‌سازی بازی‌های لیگ (ادمین)
router.post('/simulate', authMiddleware(['admin']), async (req, res) => {
  try {
    const leagueName = typeof req.body?.leagueName === 'string' ? req.body.leagueName.trim() : '';
    if (!leagueName || !LEAGUES.includes(leagueName)) {
      return res.status(400).json({ success: false, message: 'لیگ انتخاب‌شده معتبر نیست' });
    }

    const existing = await Match.countDocuments({
      league: leagueName,
      matchType: 'league',
      week: 0
    });
    if (existing > 0) {
      return res.status(409).json({ success: false, message: 'بازی‌های آزمایشی این لیگ قبلاً ایجاد شده‌اند' });
    }

    const teams = await User.find({
      'league.currentLeague': leagueName,
      teamName: { $exists: true, $nin: ['', null] },
      'players.0': { $exists: true }
    }).limit(10).lean();

    if (teams.length < 2) {
      return res.status(400).json({ success: false, message: 'تیم کافی نیست' });
    }

    const fixtures = [];
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        fixtures.push({ home: teams[i], away: teams[j] });
        fixtures.push({ home: teams[j], away: teams[i] });
      }
    }

    let simulated = 0;
    for (const fixture of fixtures) {
      const homePower = Math.max(1, Number(fixture.home.teamPower) || 50);
      const awayPower = Math.max(1, Number(fixture.away.teamPower) || 50);
      const homeAdvantage = homePower * 1.15;
      const totalPower = homeAdvantage + awayPower;
      const homeScore = Math.max(0, Math.round((homeAdvantage / totalPower) * 5 + Math.random() * 3));
      const awayScore = Math.max(0, Math.round((awayPower / totalPower) * 5 + Math.random() * 3));

      await Match.create({
        homeTeam: fixture.home._id,
        awayTeam: fixture.away._id,
        homeTeamName: fixture.home.teamName || fixture.home.username,
        awayTeamName: fixture.away.teamName || fixture.away.username,
        stadium: 'ورزشگاه مرکزی',
        league: leagueName,
        matchType: 'league',
        week: 0,
        score: { home: homeScore, away: awayScore },
        isFinished: true,
        resultProcessedAt: new Date(),
        resultProcessingPending: false
      });

      const homeInc = {
        'league.matchesPlayed': 1,
        'league.goalsFor': homeScore,
        'league.goalsAgainst': awayScore,
        'league.points': homeScore > awayScore ? 3 : homeScore === awayScore ? 1 : 0
      };
      const awayInc = {
        'league.matchesPlayed': 1,
        'league.goalsFor': awayScore,
        'league.goalsAgainst': homeScore,
        'league.points': awayScore > homeScore ? 3 : awayScore === homeScore ? 1 : 0
      };

      await Promise.all([
        User.updateOne({ _id: fixture.home._id }, { $inc: homeInc }),
        User.updateOne({ _id: fixture.away._id }, { $inc: awayInc })
      ]);
      simulated += 1;
    }

    return res.json({ success: true, message: `${simulated} بازی شبیه‌سازی شد`, simulated });
  } catch (error) {
    console.error('Error simulating matches:', error);
    return res.status(500).json({ success: false, message: 'خطا در شبیه‌سازی' });
  }
});

module.exports = router;
