const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  shopPlayerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  name: { type: String, required: true },
  number: { type: Number, default: null },
  age: { type: Number, required: true },
  image: { type: String, default: null },
  overall: { type: Number, required: true },
  position: { 
    type: String, 
    enum: ['GK', 'DF', 'MF', 'FW'],
    required: true 
  },
  skills: {
    speed: { type: Number, default: 50, min: 1, max: 99 },
    shot: { type: Number, default: 50, min: 1, max: 99 },
    pass: { type: Number, default: 50, min: 1, max: 99 },
    stamina: { type: Number, default: 50, min: 1, max: 99 },
    defense: { type: Number, default: 50, min: 1, max: 99 },
    dribble: { type: Number, default: 50, min: 1, max: 99 },
    physical: { type: Number, default: 50, min: 1, max: 99 }
  },
  contract: {
    expiresAt: { type: Date, required: true },
    originalCost: { type: Number, default: 0 },
    isBasePlayer: { type: Boolean, default: true }
  },
  isInjured: { type: Boolean, default: false },
  injuryEndTime: { type: Date }
});

const coachSchema = new mongoose.Schema({
  shopCoachId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coach', default: null },
  name: { type: String, required: true },
  quality: { type: Number, required: true, min: 1, max: 5 },
  contract: {
    expiresAt: { type: Date, required: true },
    originalCost: { type: Number, required: true }
  }
});

const facilitySchema = new mongoose.Schema({
  level: { type: Number, default: 1, min: 1, max: 20 },
  lastCollection: { type: Date, default: Date.now },
  currentCoins: { type: Number, default: 0 }
});

const userSchema = new mongoose.Schema({
  username: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true
  },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  teamName: { 
    type: String, 
    default: '',
    maxlength: 20,
    trim: true
  },
  manager: { type: String, default: '', trim: true, maxlength: 60 },
  description: { type: String, default: '', maxlength: 500 },
  teamLogo: { type: String, default: null },
  teamCity: { type: String, default: 'تهران' },
  coins: { type: Number, default: 10000, min: 0 },
  banknotes: { type: Number, default: 10, min: 0 },
    // جوایز روزانه (چرخه ۱۰ روزه؛ اگر روزی جا بیفتد به روز ۱ برمی‌گردد)
  dailyReward: {
    day: { type: Number, default: 0 },         // روز دریافت‌شده در این چرخه (0..10)
    lastClaimAt: { type: Date, default: null }  // آخرین زمان دریافت
  },

  teamPower: { type: Number, default: 0 },
    formation: { type: String, default: '4-3-3' },
  playStyle: { type: String, default: 'متوازن' },
  teamColors: {
    primary: { type: String, default: '#1e88e5' },
    secondary: { type: String, default: '#ff9800' }
  },

  
  facilities: {
    sponsor: { type: facilitySchema, default: () => ({}) },
    stadium: { type: facilitySchema, default: () => ({}) },
    tvRights: { type: facilitySchema, default: () => ({}) },
    youthCamp: { type: facilitySchema, default: () => ({}) }
  },
  
  players: [playerSchema],
  coach: { type: coachSchema, default: null },
  
  league: {
    currentLeague: { type: String, default: 'لیگ محلات دسته 3' },
    points: { type: Number, default: 0 },
    goalsFor: { type: Number, default: 0 },
    goalsAgainst: { type: Number, default: 0 },
    matchesPlayed: { type: Number, default: 0 }
  },

  squad: {
    formation: { type: String, default: '4-4-2' },
    fieldPlayers: [{
      positionId: String,
      playerId: { type: mongoose.Schema.Types.ObjectId },
      playerData: { type: mongoose.Schema.Types.Mixed }
    }],
    gameStyle: { type: mongoose.Schema.Types.Mixed, default: {} },
    specialRoles: { type: mongoose.Schema.Types.Mixed, default: {} },
    gameStates: { type: mongoose.Schema.Types.Mixed, default: {} },
    savedFormations: [{ type: mongoose.Schema.Types.Mixed }],
    applied: { type: Boolean, default: false },
    appliedAt: { type: Date },
    substitutionsUsed: { type: Number, default: 0, min: 0, max: 5 },
    lastUpdated: { type: Date }
  },
  
  monthlyStats: {
    playersFired: { type: Number, default: 0 },
    lastReset: { type: Date, default: Date.now }
  },
  monthlyRewardMonth: { type: String, default: null },
  championships: { type: Number, default: 0, min: 0 },
  creditedPaymentTransactions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }],
  processedLeagueMatchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Match' }],
  processedMatchIncomeKeys: [{ type: String }],
  processedPurchaseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Purchase' }],
  processedOfferIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Offer' }],
  
  settings: {
    teamNameChanged: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

// محاسبه قدرت تیم
userSchema.pre('save', function(next) {
  // فقط هنگام تغییر فهرست بازیکنان، قدرت پایه تیم را دوباره محاسبه کن.
  // در غیر این صورت قدرتی که از ترکیب و تاکتیک اعمال شده نباید بازنویسی شود.
  if (this.isModified('players') && this.players.length > 0) {
    const totalPower = this.players.reduce((sum, player) => sum + (Number(player.overall) || 0), 0);
    this.teamPower = Math.round(totalPower / this.players.length);
  }
  next();
});

// ایندکس برای بهینه‌سازی جستجوها
userSchema.index({ 'league.currentLeague': 1, 'league.points': -1 });
userSchema.index({ teamPower: -1 });
userSchema.index({ username: 1 });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);