const mongoose = require('mongoose');

/**
 * Poll types:
 *  - 'movie'        : Vote on which movie to watch (multiple options)
 *  - 'timing'       : Vote on what time to watch
 *  - 'confirmation' : Yes/No — are you joining the watch session?
 */
const pollSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['movie', 'timing', 'confirmation'],
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    options: [
      {
        label: { type: String, required: true },
        // For movie polls: store the movie ID
        movieId: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie' },
        votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      },
    ],
    status: {
      // 'open' | 'closed' | 'confirmed'
      type: String,
      enum: ['open', 'closed', 'confirmed'],
      default: 'open',
    },
    // Host's final decision (overrides majority for confirmation polls)
    hostDecision: {
      type: Boolean,
      default: null,
    },
    // Resolved option index (chosen by votes or host)
    resolvedOptionIndex: {
      type: Number,
      default: null,
    },
    expiresAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Poll', pollSchema);
