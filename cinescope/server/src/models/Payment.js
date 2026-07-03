const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
    },
    // Users who confirmed 'yes' in the confirmation poll
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        // 'pending' | 'paid' | 'failed'
        status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
        stripePaymentIntentId: { type: String, default: '' },
        paidAt: { type: Date },
      },
    ],
    pricePerHead: {
      // in USD cents
      type: Number,
      required: true,
    },
    watchSessionId: {
      type: String,
      default: '',
    },
    watchScheduledAt: {
      type: Date,
    },
    status: {
      // 'pending' | 'ready' | 'watching' | 'completed'
      type: String,
      enum: ['pending', 'ready', 'watching', 'completed'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Payment', paymentSchema);
