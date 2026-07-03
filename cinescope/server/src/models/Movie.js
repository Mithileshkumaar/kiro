const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    genre: [String],
    language: {
      type: String,
      default: 'English',
    },
    duration: {
      // in minutes
      type: Number,
      required: true,
    },
    releaseYear: {
      type: Number,
    },
    poster: {
      type: String,
      default: '',
    },
    videoUrl: {
      // URL to the hosted video (e.g. CDN / streaming URL)
      type: String,
      required: true,
    },
    pricePerHead: {
      // in USD cents
      type: Number,
      required: true,
      default: 299,
    },
    averageRating: {
      type: Number,
      default: 0,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Movie', movieSchema);
