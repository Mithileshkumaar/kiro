const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { nanoid } = require('nanoid');
const Payment = require('../models/Payment');
const Movie = require('../models/Movie');
const Group = require('../models/Group');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/payments/create - Host creates a payment session for a group movie
router.post('/create', protect, async (req, res) => {
  try {
    const { groupId, movieId, participants, watchScheduledAt } = req.body;

    const [group, movie] = await Promise.all([Group.findById(groupId), Movie.findById(movieId)]);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!movie) return res.status(404).json({ message: 'Movie not found' });

    if (group.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the host can initiate payment' });
    }

    const watchSessionId = nanoid(16);

    const payment = await Payment.create({
      group: groupId,
      movie: movieId,
      participants: participants.map((uid) => ({ user: uid, status: 'pending' })),
      pricePerHead: movie.pricePerHead,
      watchSessionId,
      watchScheduledAt: watchScheduledAt || null,
      status: 'pending',
    });

    // Post a payment message in the group chat
    const msg = await Message.create({
      group: groupId,
      sender: req.user._id,
      type: 'payment',
      content: `Payment created for "${movie.title}" — ₹${(movie.pricePerHead / 100).toFixed(2)} per person`,
      payment: payment._id,
    });

    const populatedMsg = await Message.findById(msg._id)
      .populate('sender', 'username avatar')
      .populate({ path: 'payment', populate: { path: 'movie', select: 'title poster pricePerHead' } });

    req.io.to(groupId).emit('chat:message', populatedMsg);
    req.io.to(groupId).emit('payment:created', payment);

    res.status(201).json(payment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payments/:paymentId/checkout - User creates a Stripe PaymentIntent
router.post('/:paymentId/checkout', protect, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId).populate('movie');
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    const participant = payment.participants.find((p) => p.user.toString() === req.user._id.toString());
    if (!participant) return res.status(403).json({ message: 'You are not part of this payment' });
    if (participant.status === 'paid') return res.status(400).json({ message: 'Already paid' });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: payment.pricePerHead,
      currency: 'inr',
      metadata: {
        paymentId: payment._id.toString(),
        userId: req.user._id.toString(),
      },
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payments/:paymentId/confirm - Mark a user's payment as paid
router.post('/:paymentId/confirm', protect, async (req, res) => {
  try {
    const { stripePaymentIntentId } = req.body;
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    const participant = payment.participants.find((p) => p.user.toString() === req.user._id.toString());
    if (!participant) return res.status(403).json({ message: 'Not a participant' });

    participant.status = 'paid';
    participant.stripePaymentIntentId = stripePaymentIntentId || '';
    participant.paidAt = new Date();

    // Check if all participants have paid
    const allPaid = payment.participants.every((p) => p.status === 'paid');
    if (allPaid) payment.status = 'ready';

    await payment.save();

    req.io.to(payment.group.toString()).emit('payment:updated', payment);

    res.json(payment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/payments/:paymentId - Get payment details
router.get('/:paymentId', protect, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId)
      .populate('movie')
      .populate('participants.user', 'username avatar');
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json(payment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
