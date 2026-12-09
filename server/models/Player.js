const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  position: { type: String, required: true },
  images: [String],
  skills: {
    power: Number,
    speed: Number,
    shot: Number,
    pass: Number,
    dribble: Number,
    defense: Number
  },
  priceCoin: Number,
  priceCash: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Player', playerSchema);