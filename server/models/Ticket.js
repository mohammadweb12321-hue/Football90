const mongoose = require('mongoose');

const ticketMessageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ['user', 'admin'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const ticketSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: String,
    default: 'پشتیبانی',
    enum: ['پشتیبانی', 'فنی', 'مالی', 'عمومی']
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['pending', 'answered', 'closed'],
    default: 'pending'
  },
  message: {
    type: String,
    required: true
  },
  messages: [ticketMessageSchema],
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastReplyAt: {
    type: Date
  }
}, {
  timestamps: true
});

// ایندکس برای جستجوی سریع‌تر
ticketSchema.index({ user: 1, status: 1 });
ticketSchema.index({ createdAt: -1 });

module.exports = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
