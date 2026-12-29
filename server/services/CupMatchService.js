const Cup = require('../models/Cup');
const Match = require('../models/Match');
const User = require('../models/user');
const { LeagueService } = require('./LeagueService');

class CupMatchService {

  static getRoundMatches(bracket, roundKey) {
    const round = bracket[roundKey];
    if (!round) return [];
    return Array.isArray(round) ? round : [round];
  }

  static async scheduleRound(cupId, roundKey) {
    const cup = await Cup.findById(cupId);
    if (!cup || !cup.bracket) return [];

    const matches = CupMatchService.getRoundMatches(cup.bracket, roundKey);
    const created = [];
    let slotIndex = 0;

    for (let i = 0; i < matches.length; i++) {
      const bracketMatch = matches[i];
      if (!bracketMatch.team1 || !bracketMatch.team2) continue;
      if (bracketMatch.status === 'finished') continue;

      const existing = await Match.findOne({
        cupId: cup._id,
        cupRound: roundKey,
        cupMatchIndex: i,
        isFinished: false
      });

      if (existing) {
        created.push(existing);
        continue;
      }

      const homeUser = await User.findById(bracketMatch.team1).lean();
      const awayUser = await User.findById(bracketMatch.team2).lean();
      if (!homeUser || !awayUser) continue;

      const startTime = LeagueService.getKickoffTime(slotIndex++);
      const match = new Match({
        homeTeam: bracketMatch.team1,
        awayTeam: bracketMatch.team2,
        homeTeamName: homeUser.teamName,
        awayTeamName: awayUser.teamName,
        homeTeamLogo: homeUser.teamLogo,
        awayTeamLogo: awayUser.teamLogo,
        stadium: 'ورزشگاه مرکزی',
        league: `جام حذفی - ${cup.name}`,
        matchType: 'cup',
        cupId: cup._id,
        cupRound: roundKey,
        cupMatchIndex: i,
        week: 0,
        startTime
      });

      await match.save();
      bracketMatch.matchId = match._id;
      bracketMatch.status = 'scheduled';
      const MatchService = require('./MatchService');
      MatchService.scheduleMatch(match._id);
      created.push(match);
    }

    await cup.save();
    return created;
  }

  static async processCupResult(match) {
    if (match.matchType !== 'cup' || !match.cupId) return;

    const cup = await Cup.findById(match.cupId);
    if (!cup) return;

    const roundKey = match.cupRound;
    const index = match.cupMatchIndex;
    const matches = CupMatchService.getRoundMatches(cup.bracket, roundKey);
    const bracketMatch = matches[index];
    if (!bracketMatch || bracketMatch.status === 'finished') return;

    bracketMatch.team1Score = match.score.home;
    bracketMatch.team2Score = match.score.away;
    bracketMatch.status = 'finished';

    if (match.score.home > match.score.away) {
      bracketMatch.winner = bracketMatch.team1;
    } else if (match.score.away > match.score.home) {
      bracketMatch.winner = bracketMatch.team2;
    } else {
      bracketMatch.winner = bracketMatch.team1;
    }

    if (roundKey === 'final') {
      cup.winner = bracketMatch.winner;
      cup.runnerUp = bracketMatch.winner?.toString() === bracketMatch.team1?.toString()
        ? bracketMatch.team2
        : bracketMatch.team1;
      cup.status = 'finished';
      cup.finishedAt = new Date();
    } else {
      await cup.updateNextRound(roundKey, index);
    }

    await cup.save();

    if (roundKey !== 'final') {
      const nextRoundMap = {
        round16: 'quarterfinal',
        quarterfinal: 'semifinal',
        semifinal: 'final'
      };
      const nextRound = nextRoundMap[roundKey];
      if (nextRound) {
        const roundMatches = CupMatchService.getRoundMatches(cup.bracket, roundKey);
        const allFinished = roundMatches.every(m => m.status === 'finished');
        if (allFinished) {
          await CupMatchService.scheduleRound(cup._id, nextRound);
          if (roundKey === 'semifinal') {
            const losers = roundMatches.map(m =>
              m.winner?.toString() === m.team1?.toString() ? m.team2 : m.team1
            );
            if (losers[0] && losers[1]) {
              cup.bracket.thirdplace.team1 = losers[0];
              cup.bracket.thirdplace.team2 = losers[1];
              await cup.save();
              await CupMatchService.scheduleRound(cup._id, 'thirdplace');
            }
          }
        }
      }
    }
  }

  static async scheduleActiveCup(cupId) {
    const cup = await Cup.findById(cupId);
    if (!cup || cup.status !== 'in_progress') return;

    const rounds = ['round16', 'quarterfinal', 'semifinal', 'final', 'thirdplace'];
    for (const roundKey of rounds) {
      const matches = CupMatchService.getRoundMatches(cup.bracket, roundKey);
      const hasTeams = matches.some(m => m.team1 && m.team2);
      const hasUnfinished = matches.some(m => m.team1 && m.team2 && m.status !== 'finished');
      if (hasTeams && hasUnfinished) {
        await CupMatchService.scheduleRound(cupId, roundKey);
        break;
      }
    }
  }
}

module.exports = CupMatchService;
