const mongoose = require('mongoose');

const matchEventSchema = new mongoose.Schema({
  minute: { type: Number, required: true },
  type: {
    type: String,
    enum: ['goal', 'yellowCard', 'redCard', 'injury', 'penalty', 'substitution', 'foul', 'corner', 'freeKick'],
    required: true
  },
  team: { type: String, enum: ['home', 'away'], required: true },
  playerId: { type: mongoose.Schema.Types.ObjectId },
  playerName: { type: String },
  description: { type: String, required: true }
});

const matchSchema = new mongoose.Schema({
  homeTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  awayTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  homeTeamName: { type: String, required: true },
  awayTeamName: { type: String, required: true },
  homeTeamLogo: { type: String },
  awayTeamLogo: { type: String },
  stadium: { type: String, required: true },
  league: { type: String, required: true },

  matchType: { type: String, enum: ['league', 'cup'], default: 'league' },
  cupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cup' },
  cupRound: { type: String },
  cupMatchIndex: { type: Number },

  week: { type: Number, default: 1 },

  score: {
    home: { type: Number, default: 0 },
    away: { type: Number, default: 0 }
  },

  events: [matchEventSchema],
  isFinished: { type: Boolean, default: false },
  resultProcessedAt: { type: Date, default: null },
  resultProcessingPending: { type: Boolean, default: false },
  simulationStarted: { type: Boolean, default: false },
  matchTime: { type: Number, default: 0 },
  startTime: { type: Date, default: Date.now },
  ballPosition: {
    x: { type: Number, default: 50 },
    y: { type: Number, default: 50 }
  },
  possession: { type: String, enum: ['home', 'away'], default: 'home' }
}, {
  timestamps: true
});

matchSchema.index({ isFinished: 1, startTime: -1 });
matchSchema.index({ league: 1, week: 1 });
matchSchema.index({ matchType: 1, cupId: 1, cupRound: 1 });
matchSchema.index({ homeTeam: 1, awayTeam: 1, isFinished: 1 });

module.exports = mongoose.model('Match', matchSchema);
