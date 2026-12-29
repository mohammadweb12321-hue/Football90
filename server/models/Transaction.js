const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 1
  },
  package: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  authority: {
    type: String,
    unique: true,
    sparse: true
  },
  status: {
    type: String,
    enum: ['pending', 'verifying', 'success', 'failed', 'verified'],
    default: 'pending',
    index: true
  },
  refId: { type: String },
  zarinpalData: { type: mongoose.Schema.Types.Mixed },
  webhookData: { type: mongoose.Schema.Types.Mixed },
  creditedAt: { type: Date, default: null }
}, {
  timestamps: true
});

transactionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
