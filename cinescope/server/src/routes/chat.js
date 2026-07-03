const express = require('express');
const Message = require('../models/Message');
const Group = require('../models/Group');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/chat/:groupId - Fetch chat history
router.get('/:groupId', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!group.members.some((m) => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not a group member' });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const messages = await Message.find({ group: req.params.groupId })
      .populate('sender', 'username avatar')
      .populate({ path: 'poll' })
      .populate({ path: 'payment', populate: { path: 'movie', select: 'title poster pricePerHead' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/chat/:groupId - Send a text message
router.post('/:groupId', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!group.members.some((m) => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not a group member' });
    }

    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    const message = await Message.create({
      group: req.params.groupId,
      sender: req.user._id,
      type: 'text',
      content: content.trim(),
    });

    const populated = await Message.findById(message._id).populate('sender', 'username avatar');

    // Broadcast to group room
    req.io.to(req.params.groupId).emit('chat:message', populated);

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
