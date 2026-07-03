const express = require('express');
const { nanoid } = require('nanoid');
const Group = require('../models/Group');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/groups - Create new group
router.post('/', protect, async (req, res) => {
  try {
    const { name, description, avatar } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    const inviteCode = nanoid(10);
    const group = await Group.create({
      name,
      description: description || '',
      avatar: avatar || '',
      host: req.user._id,
      members: [req.user._id],
      inviteCode,
    });

    await User.findByIdAndUpdate(req.user._id, { $push: { groups: group._id } });

    const populated = await Group.findById(group._id).populate('host members', '-password');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/groups - Get user's groups
router.get('/', protect, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id }).populate('host members', '-password');
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/groups/:id - Get group details
router.get('/:id', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id).populate('host members', '-password');
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!group.members.some((m) => m._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }
    res.json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/groups/join/:inviteCode - Join via invite code
router.post('/join/:inviteCode', protect, async (req, res) => {
  try {
    const group = await Group.findOne({ inviteCode: req.params.inviteCode });
    if (!group) {
      return res.status(404).json({ message: 'Invalid invite code' });
    }

    if (group.members.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are already a member of this group' });
    }

    group.members.push(req.user._id);
    await group.save();

    await User.findByIdAndUpdate(req.user._id, { $push: { groups: group._id } });

    const populated = await Group.findById(group._id).populate('host members', '-password');

    // Emit socket event to group members
    req.io.to(group._id.toString()).emit('group:memberJoined', {
      group: populated,
      user: { _id: req.user._id, username: req.user.username, avatar: req.user.avatar },
    });

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/groups/:id/leave - Leave group
router.delete('/:id/leave', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    group.members = group.members.filter((m) => m.toString() !== req.user._id.toString());
    await group.save();

    await User.findByIdAndUpdate(req.user._id, { $pull: { groups: group._id } });

    req.io.to(group._id.toString()).emit('group:memberLeft', {
      groupId: group._id,
      userId: req.user._id,
    });

    res.json({ message: 'Left the group' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
