const mongoose = require('mongoose');

const coachSchema = new mongoose.Schema({
  image: String,
  groupTraining: Number,
  individualTraining: Number,
  formations: Number,
  priceCoin: Number,
  priceCash: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Coach', coachSchema);