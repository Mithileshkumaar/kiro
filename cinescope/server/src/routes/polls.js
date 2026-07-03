const express = require('express');
const Poll = require('../models/Poll');
const Message = require('../models/Message');
const Group = require('../models/Group');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/polls/:groupId - Create a poll in a group
router.post('/:groupId', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!group.members.some((m) => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not a group member' });
    }

    const { type, question, options, expiresAt } = req.body;

    if (!type || !question || !options || options.length < 2) {
      return res.status(400).json({ message: 'type, question, and at least 2 options are required' });
    }

    const poll = await Poll.create({
      group: req.params.groupId,
      createdBy: req.user._id,
      type,
      question,
      options: options.map((opt) => ({
        label: opt.label,
        movieId: opt.movieId || null,
        votes: [],
      })),
      expiresAt: expiresAt || null,
    });

    // Post a poll message into the group chat
    const message = await Message.create({
      group: req.params.groupId,
      sender: req.user._id,
      type: 'poll',
      content: question,
      poll: poll._id,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar')
      .populate('poll');

    req.io.to(req.params.groupId).emit('chat:message', populatedMessage);
    req.io.to(req.params.groupId).emit('poll:created', poll);

    res.status(201).json(poll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/polls/:pollId/vote - Cast or change a vote
router.post('/:pollId/vote', protect, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.pollId);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }
    if (poll.status !== 'open') {
      return res.status(400).json({ message: 'Poll is closed' });
    }

    const { optionIndex } = req.body;
    if (optionIndex === undefined || optionIndex < 0 || optionIndex >= poll.options.length) {
      return res.status(400).json({ message: 'Invalid option index' });
    }

    const userId = req.user._id.toString();

    // Remove previous votes
    poll.options.forEach((opt) => {
      opt.votes = opt.votes.filter((v) => v.toString() !== userId);
    });

    // Add new vote
    poll.options[optionIndex].votes.push(req.user._id);
    await poll.save();

    req.io.to(poll.group.toString()).emit('poll:updated', poll);

    res.json(poll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/polls/:pollId/close - Host closes the poll and optionally overrides
router.post('/:pollId/close', protect, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.pollId);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    const group = await Group.findById(poll.group);
    if (group.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the host can close a poll' });
    }

    // For confirmation polls: hostDecision can override majority
    const { hostDecision, resolvedOptionIndex } = req.body;

    poll.status = 'confirmed';
    if (hostDecision !== undefined) poll.hostDecision = hostDecision;
    if (resolvedOptionIndex !== undefined) poll.resolvedOptionIndex = resolvedOptionIndex;

    await poll.save();

    req.io.to(poll.group.toString()).emit('poll:closed', poll);

    res.json(poll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/polls/:pollId - Get poll details
router.get('/:pollId', protect, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.pollId)
      .populate('createdBy', 'username avatar')
      .populate('options.votes', 'username avatar')
      .populate('options.movieId', 'title poster');

    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }
    res.json(poll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
