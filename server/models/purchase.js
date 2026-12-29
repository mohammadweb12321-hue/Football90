const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  packageType: { type: String, enum: ['coins', 'banknotes'], required: true },
  packageName: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 1 },
  status: { type: String, default: 'pending', enum: ['pending', 'approving', 'approved', 'rejected'] },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Purchase', purchaseSchema);