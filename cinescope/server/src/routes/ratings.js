const express = require('express');
const Rating = require('../models/Rating');
const Movie = require('../models/Movie');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/ratings - Submit a rating
router.post('/', protect, async (req, res) => {
  try {
    const { movieId, groupId, score, review } = req.body;

    if (!movieId || !score) {
      return res.status(400).json({ message: 'movieId and score are required' });
    }
    if (score < 1 || score > 10) {
      return res.status(400).json({ message: 'Score must be between 1 and 10' });
    }

    // Upsert: update if exists, create if not
    const rating = await Rating.findOneAndUpdate(
      { user: req.user._id, movie: movieId },
      { score, review: review || '', group: groupId || null },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate('user', 'username avatar').populate('movie', 'title poster');

    // Recalculate movie average
    const allRatings = await Rating.find({ movie: movieId });
    const avg = allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length;
    await Movie.findByIdAndUpdate(movieId, {
      averageRating: parseFloat(avg.toFixed(1)),
      totalRatings: allRatings.length,
    });

    // If this was from a group watch, share the rating to group chat
    if (groupId) {
      const msg = await Message.create({
        group: groupId,
        sender: req.user._id,
        type: 'system',
        content: `${req.user.username} rated "${rating.movie.title}" ${score}/10${review ? `: "${review}"` : ''}`,
      });
      const populated = await Message.findById(msg._id).populate('sender', 'username avatar');
      req.io.to(groupId).emit('chat:message', populated);
    }

    res.status(201).json(rating);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You have already rated this movie' });
    }
    res.status(500).json({ message: err.message });
  }
});

// GET /api/ratings/movie/:movieId - Get all ratings for a movie
router.get('/movie/:movieId', async (req, res) => {
  try {
    const ratings = await Rating.find({ movie: req.params.movieId })
      .populate('user', 'username avatar')
      .sort({ createdAt: -1 });
    res.json(ratings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/ratings/user/:userId - Get ratings by a user
router.get('/user/:userId', async (req, res) => {
  try {
    const ratings = await Rating.find({ user: req.params.userId })
      .populate('movie', 'title poster')
      .sort({ createdAt: -1 });
    res.json(ratings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
