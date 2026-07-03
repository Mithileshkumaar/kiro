const express = require('express');
const Movie = require('../models/Movie');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/movies - List all movies
router.get('/', async (req, res) => {
  try {
    const { genre, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (genre) query.genre = genre;
    if (search) query.title = { $regex: search, $options: 'i' };

    const movies = await Movie.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ releaseYear: -1 });

    const total = await Movie.countDocuments(query);

    res.json({ movies, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/movies/:id - Get single movie
router.get('/:id', async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    res.json(movie);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/movies - Create a movie (admin only, demo endpoint)
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, genre, language, duration, releaseYear, poster, videoUrl, pricePerHead } = req.body;

    if (!title || !duration || !videoUrl) {
      return res.status(400).json({ message: 'title, duration, and videoUrl are required' });
    }

    const movie = await Movie.create({
      title,
      description,
      genre: genre || [],
      language,
      duration,
      releaseYear,
      poster,
      videoUrl,
      pricePerHead: pricePerHead || 299,
    });

    res.status(201).json(movie);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
