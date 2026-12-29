const Match = require('../models/Match');
const User = require('../models/user');
const CoinService = require('./CoinService.js');

const activeSimulations = new Set();
const scheduledTimeouts = new Map();

class MatchService {

  static getEffectiveTeamPower(team) {
    if (!team) return 50;

    if (team.squad?.applied && team.squad?.fieldPlayers?.length >= 11) {
      let total = 0;
      team.squad.fieldPlayers.forEach(fp => {
        total += (fp.playerData?.overall || fp.overall || 50);
      });
      let power = Math.round(total / team.squad.fieldPlayers.length);
      const style = team.squad.gameStyle || {};
      if (style.possession) power += 5;
      if (style.counter_attack) power += 3;
      if (style.passing) power += 4;
      if (style.dribbling) power += 3;
      const captainValue = team.squad.specialRoles?.captain;
      const captainId = (captainValue?._id || captainValue?.playerId || captainValue)?.toString();
      if (captainId && team.squad.fieldPlayers.some((player) => player.playerId?.toString() === captainId)) {
        power += 2;
      }
      return power;
    }

    return team.teamPower || 50;
  }

  static async createMatch(homeTeamId, awayTeamId, league, startTime = null, options = {}) {
    const homeTeam = await User.findById(homeTeamId);
    const awayTeam = await User.findById(awayTeamId);

    if (!homeTeam || !awayTeam) {
      throw new Error('تیم‌ها یافت نشدند');
    }

    const match = new Match({
      homeTeam: homeTeamId,
      awayTeam: awayTeamId,
      homeTeamName: homeTeam.teamName,
      awayTeamName: awayTeam.teamName,
      homeTeamLogo: homeTeam.teamLogo,
      awayTeamLogo: awayTeam.teamLogo,
      stadium: `${homeTeam.teamName} Stadium`,
      league,
      matchType: options.matchType || 'league',
      cupId: options.cupId || null,
      cupRound: options.cupRound || null,
      cupMatchIndex: options.cupMatchIndex ?? null,
      week: options.week || 1,
      startTime: startTime ? new Date(startTime) : new Date()
    });

    await match.save();
    MatchService.scheduleMatch(match._id);
    return match;
  }

  static scheduleMatch(matchId) {
    if (scheduledTimeouts.has(matchId.toString())) return;
    MatchService.simulateMatch(matchId);
  }

  static async simulateMatch(matchId) {
    const match = await Match.findById(matchId);
    if (!match || match.isFinished) return;

    const now = new Date();
    const start = new Date(match.startTime);
    const waitMs = start - now;

    if (waitMs > 0) {
      console.log(`Match ${matchId} scheduled to start in ${Math.round(waitMs / 1000)}s`);
      const timeout = setTimeout(() => {
        scheduledTimeouts.delete(matchId.toString());
        MatchService.runSimulationLoop(matchId);
      }, waitMs);
      scheduledTimeouts.set(matchId.toString(), timeout);
    } else {
      MatchService.runSimulationLoop(matchId);
    }
  }

  static async runSimulationLoop(matchId) {
    if (activeSimulations.has(matchId.toString())) return;

    const match = await Match.findById(matchId);
    if (!match || match.isFinished) return;

    activeSimulations.add(matchId.toString());

    try {
      match.simulationStarted = true;
      await match.save();
      const homeTeam = await User.findById(match.homeTeam);
      const awayTeam = await User.findById(match.awayTeam);
      if (!homeTeam || !awayTeam) {
        throw new Error('یکی از تیم‌های مسابقه دیگر وجود ندارد');
      }

      for (let minute = match.matchTime + 1; minute <= 90; minute++) {
        await MatchService.delay(2000);

        const freshMatch = await Match.findById(matchId);
        if (!freshMatch || freshMatch.isFinished) break;

        freshMatch.matchTime = minute;
        await MatchService.simulateMinute(freshMatch, homeTeam, awayTeam, minute);
        await freshMatch.save();
        MatchService.emitMatchUpdate(freshMatch);

        if (freshMatch.isFinished) break;
      }

      const finalMatch = await Match.findById(matchId);
      if (finalMatch && !finalMatch.isFinished) {
        finalMatch.isFinished = true;
        finalMatch.resultProcessingPending = true;
        await finalMatch.save();
        MatchService.emitMatchUpdate(finalMatch);
        await MatchService.processMatchResult(finalMatch, homeTeam, awayTeam);
      }
    } finally {
      activeSimulations.delete(matchId.toString());
    }
  }

  static async simulateMinute(match, homeTeam, awayTeam, minute) {
    const homePower = MatchService.getEffectiveTeamPower(homeTeam);
    const awayPower = MatchService.getEffectiveTeamPower(awayTeam);
    const totalPower = homePower + awayPower;
    match.possession = (homePower / totalPower) > Math.random() ? 'home' : 'away';

    const ballTeam = match.possession;
    match.ballPosition = {
      x: ballTeam === 'home' ? 35 + Math.random() * 30 : 55 + Math.random() * 30,
      y: 20 + Math.random() * 60
    };

    const eventProbability = 0.15;
    if (Math.random() < eventProbability) {
      const eventType = MatchService.getRandomEventType();
      const team = MatchService.getEventTeam(homePower, awayPower);
      const teamDoc = team === 'home' ? homeTeam : awayTeam;

      const event = {
        minute,
        type: eventType,
        team,
        playerName: MatchService.getRandomPlayerName(teamDoc, match, team),
        description: MatchService.generateEventDescription(eventType, team, minute, teamDoc, match)
      };

      match.events.push(event);
      match.ballPosition = {
        x: team === 'home' ? 70 + Math.random() * 20 : 10 + Math.random() * 20,
        y: 30 + Math.random() * 40
      };
      await MatchService.processEvent(event, match, homeTeam, awayTeam);
    }
  }

  static getRandomEventType() {
    const events = [
      { type: 'goal', weight: 8 },
      { type: 'yellowCard', weight: 12 },
      { type: 'redCard', weight: 2 },
      { type: 'injury', weight: 3 },
      { type: 'foul', weight: 15 },
      { type: 'corner', weight: 10 },
      { type: 'freeKick', weight: 8 },
      { type: 'penalty', weight: 2 }
    ];

    const totalWeight = events.reduce((sum, event) => sum + event.weight, 0);
    let random = Math.random() * totalWeight;

    for (const event of events) {
      random -= event.weight;
      if (random <= 0) return event.type;
    }
    return 'foul';
  }

  static getEventTeam(homePower, awayPower) {
    const homeAdvantage = 1.1;
    const totalPower = (homePower * homeAdvantage) + awayPower;
    const homeProbability = (homePower * homeAdvantage) / totalPower;
    return Math.random() < homeProbability ? 'home' : 'away';
  }

  static async processEvent(event, match, homeTeam, awayTeam) {
    const team = event.team === 'home' ? homeTeam : awayTeam;

    switch (event.type) {
      case 'goal':
        if (event.team === 'home') match.score.home++;
        else match.score.away++;
        break;
      case 'redCard':
        await MatchService.applyRedCardEffect(team);
        break;
      case 'injury':
        await MatchService.applyInjuryEffect(team);
        break;
      case 'penalty':
        if (Math.random() < 0.8) {
          if (event.team === 'home') match.score.home++;
          else match.score.away++;
        }
        break;
      default:
        break;
    }
  }

  static async applyRedCardEffect(team) {
    team.teamPower = Math.max(50, (team.teamPower || 50) - 5);
    await team.save();
  }

  static async applyInjuryEffect(team) {
    const squadIds = team.squad?.fieldPlayers?.map(fp => fp.playerId?.toString()) || [];
    const eligible = (team.players || []).filter(p => {
      const id = p._id?.toString();
      return squadIds.length === 0 || squadIds.includes(id);
    });
    const pool = eligible.length > 0 ? eligible : (team.players || []);
    const randomPlayer = pool[Math.floor(Math.random() * pool.length)];
    if (randomPlayer) {
      randomPlayer.isInjured = true;
      randomPlayer.injuryEndTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await team.save();
    }
  }

  static async processMatchResult(match, homeTeam = null, awayTeam = null) {
    const currentMatch = await Match.findById(match._id || match);
    if (!currentMatch || !currentMatch.isFinished || currentMatch.resultProcessedAt) return;

    if (currentMatch.matchType === 'league') {
      const homeGoals = Number(currentMatch.score?.home) || 0;
      const awayGoals = Number(currentMatch.score?.away) || 0;
      const homePoints = homeGoals > awayGoals ? 3 : homeGoals === awayGoals ? 1 : 0;
      const awayPoints = awayGoals > homeGoals ? 3 : homeGoals === awayGoals ? 1 : 0;
      const matchId = currentMatch._id;

      const updateLeagueRecord = async (teamId, goalsFor, goalsAgainst, points) => {
        await User.updateOne(
          { _id: teamId },
          [
            {
              $set: {
                'league.matchesPlayed': {
                  $add: [
                    { $ifNull: ['$league.matchesPlayed', 0] },
                    { $cond: [{ $in: [matchId, { $ifNull: ['$processedLeagueMatchIds', []] }] }, 0, 1] }
                  ]
                },
                'league.goalsFor': {
                  $add: [
                    { $ifNull: ['$league.goalsFor', 0] },
                    { $cond: [{ $in: [matchId, { $ifNull: ['$processedLeagueMatchIds', []] }] }, 0, goalsFor] }
                  ]
                },
                'league.goalsAgainst': {
                  $add: [
                    { $ifNull: ['$league.goalsAgainst', 0] },
                    { $cond: [{ $in: [matchId, { $ifNull: ['$processedLeagueMatchIds', []] }] }, 0, goalsAgainst] }
                  ]
                },
                'league.points': {
                  $add: [
                    { $ifNull: ['$league.points', 0] },
                    { $cond: [{ $in: [matchId, { $ifNull: ['$processedLeagueMatchIds', []] }] }, 0, points] }
                  ]
                },
                processedLeagueMatchIds: {
                  $setUnion: [
                    { $ifNull: ['$processedLeagueMatchIds', []] },
                    [matchId]
                  ]
                }
              }
            }
          ]
        );
      };

      const leagueUpdates = await Promise.all([
        updateLeagueRecord(currentMatch.homeTeam, homeGoals, awayGoals, homePoints),
        updateLeagueRecord(currentMatch.awayTeam, awayGoals, homeGoals, awayPoints)
      ]);
      if (leagueUpdates.some((result) => result.matchedCount !== 1)) {
        throw new Error('یکی از تیم‌های مسابقه برای ثبت نتیجه پیدا نشد');
      }

      const incomeFacilities = ['sponsor', 'stadium', 'tvRights', 'youthCamp'];
      for (const facilityType of incomeFacilities) {
        await CoinService.addMatchIncome(currentMatch.homeTeam, facilityType, matchId);
      }
      for (const facilityType of ['sponsor', 'tvRights', 'youthCamp']) {
        await CoinService.addMatchIncome(currentMatch.awayTeam, facilityType, matchId);
      }
    }

    if (currentMatch.matchType === 'cup') {
      const CupMatchService = require('./CupMatchService');
      await CupMatchService.processCupResult(currentMatch);
    }

    await Match.updateOne(
      { _id: currentMatch._id, resultProcessedAt: null },
      { $set: { resultProcessedAt: new Date(), resultProcessingPending: false } }
    );
    MatchService.emitMatchUpdate(currentMatch, true);
  }

  static generateEventDescription(type, team, minute, teamDoc, match) {
    const teamLabel = team === 'home' ? 'میزبان' : 'میهمان';
    const player = MatchService.getRandomPlayerName(teamDoc, match, team);
    const descriptions = {
      goal: `⚽ گل! ${player} (${teamLabel}) - دقیقه ${minute}`,
      yellowCard: `🟨 کارت زرد برای ${player} - دقیقه ${minute}`,
      redCard: `🟥 کارت قرمز برای ${player}! - دقیقه ${minute}`,
      injury: `🤕 مصدومیت ${player} - دقیقه ${minute}`,
      foul: `📢 خطا روی ${player} - دقیقه ${minute}`,
      corner: `↩️ کرنر ${teamLabel} - دقیقه ${minute}`,
      freeKick: `🎯 ضربه آزاد ${teamLabel} - دقیقه ${minute}`,
      penalty: `🎯 پنالتی ${teamLabel}! - دقیقه ${minute}`
    };
    return descriptions[type] || `رویداد در دقیقه ${minute}`;
  }

  static getRandomPlayerName(team, match, side) {
    if (team?.squad?.fieldPlayers?.length >= 11) {
      const fp = team.squad.fieldPlayers[Math.floor(Math.random() * team.squad.fieldPlayers.length)];
      return fp.playerData?.name || fp.name || 'بازیکن';
    }
    if (!team?.players || team.players.length === 0) {
      return side === 'home' ? match?.homeTeamName : match?.awayTeamName;
    }
    const player = team.players[Math.floor(Math.random() * team.players.length)];
    return player.name;
  }

  static emitMatchUpdate(match, finished = false) {
    const io = global.io;
    if (!io) return;

    const payload = {
      matchId: match._id.toString(),
      homeTeamName: match.homeTeamName,
      awayTeamName: match.awayTeamName,
      score: match.score,
      events: match.events,
      matchTime: match.matchTime,
      isFinished: match.isFinished || finished,
      ballPosition: match.ballPosition,
      possession: match.possession,
      matchType: match.matchType,
      league: match.league
    };

    io.to(`match_${match._id}`).emit('matchUpdate', payload);
    io.emit('matchUpdate', payload);
  }

  static delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async getLiveMatches() {
    const now = new Date();
    const threeHoursLater = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    return await Match.find({
      isFinished: false,
      startTime: { $lte: threeHoursLater }
    })
      .sort({ startTime: 1 })
      .populate('homeTeam', 'teamName teamLogo')
      .populate('awayTeam', 'teamName teamLogo')
      .lean();
  }

  static async resumePendingMatches() {
    const unfinishedResults = await Match.find({
      isFinished: true,
      resultProcessingPending: true
    });

    for (const match of unfinishedResults) {
      try {
        await MatchService.processMatchResult(match);
      } catch (error) {
        console.error(`Failed to recover result for match ${match._id}:`, error.message);
      }
    }

    const pending = await Match.find({
      isFinished: false,
      simulationStarted: true,
      matchTime: { $lt: 90 }
    });

    for (const match of pending) {
      MatchService.runSimulationLoop(match._id);
    }

    const due = await Match.find({
      isFinished: false,
      simulationStarted: false
    });

    for (const match of due) {
      MatchService.scheduleMatch(match._id);
    }

    console.log(`✅ Recovered ${unfinishedResults.length} results, resumed ${pending.length} active + scheduled ${due.length} pending matches`);
  }
}

module.exports = MatchService;
