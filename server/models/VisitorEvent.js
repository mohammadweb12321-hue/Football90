const mongoose = require('mongoose');

const visitorEventSchema = new mongoose.Schema({
  fingerprint: { type: String, required: true },
  day: { type: String, required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

visitorEventSchema.index({ fingerprint: 1, day: 1 }, { unique: true });
visitorEventSchema.index({ day: 1 });

module.exports = mongoose.models.VisitorEvent || mongoose.model('VisitorEvent', visitorEventSchema);
