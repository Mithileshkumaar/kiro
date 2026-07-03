const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      // 'text' | 'system' | 'poll' | 'payment' | 'watch'
      type: String,
      enum: ['text', 'system', 'poll', 'payment', 'watch'],
      default: 'text',
    },
    content: {
      type: String,
      default: '',
    },
    // Reference to a Poll document if type === 'poll'
    poll: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Poll',
    },
    // Reference to a Payment document if type === 'payment'
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Message', messageSchema);
