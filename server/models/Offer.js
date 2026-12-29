const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  // بازیکنان فروشگاه که در این آفر عرضه می‌شوند
  players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
  // قیمت نهایی آفر به تومان (فقط پول واقعی)
  price: { type: Number, required: true, min: 1 },
  // مجموع قیمت عادی بازیکن‌ها (برای نمایش تخفیف)
  originalTotal: { type: Number, default: 0 },
  durationHours: { type: Number, default: 48 },
  expiresAt: { type: Date, required: true },
  status: { type: String, enum: ['active', 'processing', 'sold', 'expired'], default: 'active' },
  soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  soldAt: { type: Date, default: null }
}, { timestamps: true });

offerSchema.index({ status: 1, expiresAt: 1 });

module.exports = mongoose.models.Offer || mongoose.model('Offer', offerSchema);
