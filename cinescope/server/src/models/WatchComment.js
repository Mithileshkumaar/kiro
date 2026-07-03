const mongoose = require('mongoose');

/**
 * Live comments posted during a synchronized watch session.
 * Timestamped against the video playback position (videoTimestamp in seconds).
 */
const watchCommentSchema = new mongoose.Schema(
  {
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: true,
      maxlength: 300,
    },
    // Playback position in seconds when the comment was posted
    videoTimestamp: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('WatchComment', watchCommentSchema);
