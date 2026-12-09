const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  round: { 
    type: String, 
    enum: ['round16', 'quarterfinal', 'semifinal', 'final', 'thirdplace'],
    required: true 
  },
  cup: { type: mongoose.Schema.Types.ObjectId, ref: 'Cup', required: true },
  team1: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  team2: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  team1Score: { type: Number, default: null },
  team2Score: { type: Number, default: null },
  winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { 
    type: String, 
    enum: ['scheduled', 'in_progress', 'finished', 'cancelled'],
    default: 'scheduled'
  },
  date: { type: Date },
  venue: { type: String, default: 'ورزشگاه مرکزی' }
}, { timestamps: true });

const cupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  season: { type: String, required: true },
  entryFeeBanknotes: { type: Number, default: 0, min: 0 },
  entryFeeCoins: { type: Number, default: 0, min: 0 },
  rewardBanknotes: { type: Number, default: 0, min: 0 },
  rewardCoins: { type: Number, default: 0, min: 0 },
  maxTeams: { type: Number, default: 16, min: 16 },
  minTeamsToStart: { type: Number, default: 14, min: 14 },
  registered: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User'
  }],
  status: { 
    type: String, 
    enum: ['setup', 'registration', 'in_progress', 'finished'], 
    default: 'setup' 
  },
  bracket: {
    round16: [{ 
      team1: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team2: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team1Score: { type: Number, default: null },
      team2Score: { type: Number, default: null },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      status: { type: String, default: 'scheduled' }
    }],
    quarterfinal: [{ 
      team1: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team2: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team1Score: { type: Number, default: null },
      team2Score: { type: Number, default: null },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      status: { type: String, default: 'scheduled' }
    }],
    semifinal: [{ 
      team1: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team2: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team1Score: { type: Number, default: null },
      team2Score: { type: Number, default: null },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      status: { type: String, default: 'scheduled' }
    }],
    final: { 
      team1: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team2: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team1Score: { type: Number, default: null },
      team2Score: { type: Number, default: null },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      status: { type: String, default: 'scheduled' }
    },
    thirdplace: { 
      team1: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team2: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      team1Score: { type: Number, default: null },
      team2Score: { type: Number, default: null },
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      status: { type: String, default: 'scheduled' }
    }
  },
  matches: [matchSchema],
  winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  runnerUp: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  thirdPlace: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  startedAt: { type: Date },
  finishedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// helper methods
cupSchema.methods.isFull = function() {
  return this.registered.length >= this.maxTeams;
};

cupSchema.methods.canStart = function() {
  return this.registered.length >= this.minTeamsToStart && this.status === 'registration';
};

cupSchema.methods.getUser = async function(userId) {
  return await User.findById(userId).lean();
};

cupSchema.methods.generateBracket = async function() {
  const teams = [...this.registered];
  
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [teams[i], teams[j]] = [teams[j], teams[i]];
  }

  while (teams.length < 16) {
    teams.push(null);
  }

  this.bracket = {
    round16: [
      { team1: teams[0], team2: teams[1], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[2], team2: teams[3], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[4], team2: teams[5], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[6], team2: teams[7], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[8], team2: teams[9], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[10], team2: teams[11], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[12], team2: teams[13], team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: teams[14], team2: teams[15], team1Score: null, team2Score: null, winner: null, status: 'scheduled' }
    ],
    quarterfinal: [
      { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' }
    ],
    semifinal: [
      { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
      { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' }
    ],
    final: { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' },
    thirdplace: { team1: null, team2: null, team1Score: null, team2Score: null, winner: null, status: 'scheduled' }
  };

  return this.bracket;
};

cupSchema.methods.updateNextRound = async function(roundKey, matchIndex) {
  let nextRound, nextIndex, isTeam1;

  if (roundKey === 'round16') {
    nextRound = 'quarterfinal';
    nextIndex = Math.floor(matchIndex / 2);
    isTeam1 = matchIndex % 2 === 0;
  } else if (roundKey === 'quarterfinal') {
    nextRound = 'semifinal';
    nextIndex = Math.floor(matchIndex / 2);
    isTeam1 = matchIndex % 2 === 0;
  } else if (roundKey === 'semifinal') {
    nextRound = 'final';
    nextIndex = 0;
    isTeam1 = matchIndex === 0;
  } else {
    return;
  }

  if (nextRound === 'final') {
    if (isTeam1) {
      this.bracket.final.team1 = this.bracket[roundKey][matchIndex].winner;
    } else {
      this.bracket.final.team2 = this.bracket[roundKey][matchIndex].winner;
    }
  } else {
    this.bracket[nextRound][nextIndex][isTeam1 ? 'team1' : 'team2'] = 
      this.bracket[roundKey][matchIndex].winner;
  }

  await this.save();
};

module.exports = mongoose.models.Cup || mongoose.model('Cup', cupSchema);
