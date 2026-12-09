const { CronJob } = require('cron');
const { LeagueService } = require('../services/LeagueService');
const MatchService = require('../services/MatchService');
const CupMatchService = require('../services/CupMatchService');
const Cup = require('../models/Cup');

async function ensureLeagueFixtures() {
  try {
    for (const leagueName of LeagueService.leagues) {
      await LeagueService.ensureCurrentWeekFixtures(leagueName);
    }
  } catch (error) {
    console.error('❌ League fixture job failed:', error);
  }
}

async function ensureCupMatches() {
  try {
    const cups = await Cup.find({ status: 'in_progress' });
    for (const cup of cups) {
      await CupMatchService.scheduleActiveCup(cup._id);
    }
  } catch (error) {
    console.error('❌ Cup match job failed:', error);
  }
}

async function resumeMatches() {
  try {
    await MatchService.resumePendingMatches();
  } catch (error) {
    console.error('❌ Resume matches failed:', error);
  }
}

let leagueFixtureJob = null;
let cupMatchJob = null;

try {
  leagueFixtureJob = new CronJob(
    '0 6 * * 1',
    ensureLeagueFixtures,
    null,
    true,
    'Asia/Tehran'
  );

  cupMatchJob = new CronJob(
    '*/5 * * * *',
    ensureCupMatches,
    null,
    true,
    'Asia/Tehran'
  );

  console.log('✅ League & cup match jobs scheduled');
} catch (error) {
  console.log('⚠️ League job setup failed:', error.message);
}

setTimeout(() => {
  try {
    const MatchService = require('../services/MatchService');
    MatchService.resumePendingMatches();
  } catch (e) {
    console.error('❌ Deferred resume matches failed:', e.message);
  }
}, 3000);

module.exports = {
  ensureLeagueFixtures,
  ensureCupMatches,
  resumeMatches,
  leagueFixtureJob,
  cupMatchJob
};
