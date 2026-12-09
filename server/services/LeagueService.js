const User = require('../models/user');
const Match = require('../models/Match');
const MatchService = require('./MatchService');
const { LEAGUE_DATA } = require('../config/constants');

const KICKOFF_SLOTS = [
  { day: 5, hour: 18, minute: 0 },
  { day: 6, hour: 16, minute: 0 },
  { day: 6, hour: 18, minute: 30 },
  { day: 0, hour: 18, minute: 0 },
  { day: 4, hour: 19, minute: 0 },
  { day: 3, hour: 19, minute: 0 },
  { day: 2, hour: 19, minute: 0 },
  { day: 1, hour: 19, minute: 0 }
];

class LeagueService {

  static normalizeLeagueName(name) {
    if (!name) return 'لیگ محلات دسته 3';
    return name.replace(/۳/g, '3').replace(/۲/g, '2').replace(/۱/g, '1').trim();
  }

  static getWeekStartDate(baseDate = new Date()) {
    const d = new Date(baseDate);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  static getKickoffTime(slotIndex, weekStart = null) {
    const start = weekStart || LeagueService.getWeekStartDate();
    const slot = KICKOFF_SLOTS[slotIndex % KICKOFF_SLOTS.length];
    const kickoff = new Date(start);
    const currentDay = kickoff.getDay();
    let daysToAdd = slot.day - currentDay;
    if (daysToAdd < 0) daysToAdd += 7;
    kickoff.setDate(kickoff.getDate() + daysToAdd);
    kickoff.setHours(slot.hour, slot.minute, 0, 0);
    if (kickoff <= new Date()) {
      kickoff.setDate(kickoff.getDate() + 7);
    }
    return kickoff;
  }

  static rotateTeams(teams, rounds) {
    const list = [...teams];
    for (let r = 0; r < rounds; r++) {
      const fixed = list[0];
      const rest = list.slice(1);
      const last = rest.pop();
      rest.unshift(last);
      list.splice(0, list.length, fixed, ...rest);
    }
    return list;
  }

  static getRoundRobinPairings(teams, roundNumber) {
    if (teams.length < 2) return [];

    const working = [...teams];
    if (working.length % 2 !== 0) {
      working.push(null);
    }

    const rotated = LeagueService.rotateTeams(working, roundNumber - 1);
    const pairings = [];
    const half = rotated.length / 2;

    for (let i = 0; i < half; i++) {
      const t1 = rotated[i];
      const t2 = rotated[rotated.length - 1 - i];
      if (t1 && t2) {
        if (roundNumber % 2 === 1) {
          pairings.push({ homeTeam: t1, awayTeam: t2 });
        } else {
          pairings.push({ homeTeam: t2, awayTeam: t1 });
        }
      }
    }

    return pairings;
  }

  static async getCurrentWeek(leagueName) {
    const league = LeagueService.normalizeLeagueName(leagueName);
    const teamCount = await User.countDocuments({
      'league.currentLeague': { $in: [league, leagueName] },
      teamName: { $exists: true, $nin: ['', null] }
    });
    const maxRounds = Math.max(teamCount - 1, 1);

    const lastWeekMatch = await Match.findOne({
      league: league,
      matchType: 'league'
    }).sort({ week: -1 });

    if (!lastWeekMatch) return 1;

    const unfinishedCount = await Match.countDocuments({
      league: league,
      matchType: 'league',
      week: lastWeekMatch.week,
      isFinished: false
    });

    if (unfinishedCount > 0) return lastWeekMatch.week;
    if (lastWeekMatch.week >= maxRounds) return 1;
    return lastWeekMatch.week + 1;
  }

  static async generateWeekFixtures(leagueName, weekNumber) {
    const league = LeagueService.normalizeLeagueName(leagueName);
    console.log(`📅 Generating fixtures for ${league} - Week ${weekNumber}`);

    const teams = await User.find({
      'league.currentLeague': { $in: [league, leagueName] },
      teamName: { $exists: true, $nin: ['', null] }
    }).limit(20).lean();

    if (teams.length < 2) {
      console.log(`⚠️ Not enough teams in ${league}: ${teams.length}`);
      return [];
    }

    const existingMatches = await Match.find({
      league,
      matchType: 'league',
      week: weekNumber
    });

    if (existingMatches.length > 0) {
      console.log(`✅ Week ${weekNumber} already has ${existingMatches.length} fixtures`);
      return existingMatches;
    }

    const pairings = LeagueService.getRoundRobinPairings(teams, weekNumber);
    const weekStart = LeagueService.getWeekStartDate();
    const fixtures = [];

    for (let i = 0; i < pairings.length; i++) {
      const { homeTeam, awayTeam } = pairings[i];
      const startTime = LeagueService.getKickoffTime(i, weekStart);

      const match = new Match({
        homeTeam: homeTeam._id,
        awayTeam: awayTeam._id,
        homeTeamName: homeTeam.teamName,
        awayTeamName: awayTeam.teamName,
        homeTeamLogo: homeTeam.teamLogo,
        awayTeamLogo: awayTeam.teamLogo,
        stadium: `${homeTeam.teamName} Stadium`,
        league,
        matchType: 'league',
        week: weekNumber,
        startTime
      });

      await match.save();
      MatchService.scheduleMatch(match._id);
      fixtures.push(match);
    }

    console.log(`✅ Created ${fixtures.length} matches for Week ${weekNumber}`);
    return fixtures;
  }

  static async ensureCurrentWeekFixtures(leagueName) {
    const league = LeagueService.normalizeLeagueName(leagueName);
    const week = await LeagueService.getCurrentWeek(league);
    const count = await Match.countDocuments({ league, matchType: 'league', week });
    if (count === 0) {
      return LeagueService.generateWeekFixtures(league, week);
    }
    return [];
  }

  static async simulateLeague(leagueName) {
    const league = LeagueService.normalizeLeagueName(leagueName);
    const week = await LeagueService.getCurrentWeek(league);
    return LeagueService.generateWeekFixtures(league, week);
  }

  static async simulateLeagueMatches() {
    for (const leagueName of LeagueService.leagues) {
      await LeagueService.ensureCurrentWeekFixtures(leagueName);
    }
  }

  static generateFixtures(teams) {
    const fixtures = [];
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        fixtures.push({ homeTeam: teams[i], awayTeam: teams[j] });
      }
    }
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        fixtures.push({ homeTeam: teams[j], awayTeam: teams[i] });
      }
    }
    return fixtures;
  }

  static async promoteAndRelegate() {
    console.log('🔄 Processing promotion and relegation...');
    for (let i = 0; i < LeagueService.leagues.length - 1; i++) {
      const currentLeague = LeagueService.leagues[i];
      const nextLeague = LeagueService.leagues[i + 1];
      const prevLeague = i > 0 ? LeagueService.leagues[i - 1] : null;

      const topTeams = await User.find({ 'league.currentLeague': currentLeague })
        .sort({ 'league.points': -1, 'league.goalsFor': -1, 'league.goalsAgainst': 1 })
        .limit(2);

      for (const team of topTeams) {
        team.league.currentLeague = nextLeague;
        team.league.points = 0;
        team.league.goalsFor = 0;
        team.league.goalsAgainst = 0;
        team.league.matchesPlayed = 0;
        await team.save();
        console.log(`⬆️ ${team.teamName} promoted to ${nextLeague}`);
      }

      if (prevLeague) {
        const bottomTeams = await User.find({ 'league.currentLeague': currentLeague })
          .sort({ 'league.points': 1, 'league.goalsFor': 1, 'league.goalsAgainst': -1 })
          .limit(2);
        for (const team of bottomTeams) {
          team.league.currentLeague = prevLeague;
          team.league.points = 0;
          team.league.goalsFor = 0;
          team.league.goalsAgainst = 0;
          team.league.matchesPlayed = 0;
          await team.save();
          console.log(`⬇️ ${team.teamName} relegated to ${prevLeague}`);
        }
      }
    }

    await LeagueService.distributeLeaguePrizes();
  }

  static async distributeLeaguePrizes() {
    for (const leagueName of LeagueService.leagues) {
      if (leagueName === 'لیگ ستارگان') continue;
      const leagueData = LEAGUE_DATA[leagueName];
      if (!leagueData?.prizes) continue;
      const topTeams = await User.find({ 'league.currentLeague': leagueName }).sort({ 'league.points': -1 }).limit(3);
      for (let i = 0; i < topTeams.length && i < leagueData.prizes.length; i++) {
        const team = topTeams[i];
        const prize = leagueData.prizes[i];
        team.coins += prize.coins;
        team.banknotes += prize.banknotes;
        await team.save();
        console.log(`🎁 Prize given to ${team.teamName} in ${leagueName}`);
      }
    }
  }

  static async getLeagueTable(leagueName) {
    return await User.find({ 'league.currentLeague': leagueName })
      .select('teamName teamPower league.points league.goalsFor league.goalsAgainst league.matchesPlayed');
  }

  static delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

LeagueService.leagues = [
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

module.exports = { LeagueService };
