const jwt = require('jsonwebtoken');
const User = require('../models/User');
const WatchComment = require('../models/WatchComment');
const Payment = require('../models/Payment');

/**
 * Authenticate socket connections via JWT in handshake auth.
 */
const authenticateSocket = async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Authentication error: no token'));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = await User.findById(decoded.id).select('-password');
    if (!socket.user) return next(new Error('User not found'));
    next();
  } catch (err) {
    next(new Error('Authentication error: invalid token'));
  }
};

const registerSocketHandlers = (io) => {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.user.username} (${socket.id})`);

    // ─── Group rooms ──────────────────────────────────────────────────────────

    socket.on('group:join', (groupId) => {
      socket.join(groupId);
      console.log(`${socket.user.username} joined room: ${groupId}`);
    });

    socket.on('group:leave', (groupId) => {
      socket.leave(groupId);
    });

    // ─── Typing indicators ────────────────────────────────────────────────────

    socket.on('chat:typing', ({ groupId }) => {
      socket.to(groupId).emit('chat:typing', {
        userId: socket.user._id,
        username: socket.user.username,
      });
    });

    socket.on('chat:stopTyping', ({ groupId }) => {
      socket.to(groupId).emit('chat:stopTyping', { userId: socket.user._id });
    });

    // ─── Watch session events ─────────────────────────────────────────────────

    // Join a watch session room (keyed by watchSessionId)
    socket.on('watch:join', ({ watchSessionId }) => {
      socket.join(`watch:${watchSessionId}`);
    });

    // Host broadcasts playback state to all viewers
    socket.on('watch:playbackState', ({ watchSessionId, state }) => {
      // state: { playing: bool, currentTime: number }
      socket.to(`watch:${watchSessionId}`).emit('watch:playbackState', state);
    });

    // Live watch comment
    socket.on('watch:comment', async ({ paymentId, watchSessionId, text, videoTimestamp }) => {
      try {
        const comment = await WatchComment.create({
          payment: paymentId,
          user: socket.user._id,
          text,
          videoTimestamp: videoTimestamp || 0,
        });

        const populated = await WatchComment.findById(comment._id).populate('user', 'username avatar');

        io.to(`watch:${watchSessionId}`).emit('watch:comment', populated);
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Host starts the watch session
    socket.on('watch:start', ({ watchSessionId, paymentId }) => {
      io.to(`watch:${watchSessionId}`).emit('watch:start', { watchSessionId, paymentId });
    });

    // Host ends the watch session — triggers rating prompt
    socket.on('watch:end', async ({ watchSessionId, paymentId }) => {
      try {
        await Payment.findByIdAndUpdate(paymentId, { status: 'completed' });
        io.to(`watch:${watchSessionId}`).emit('watch:end', { watchSessionId, paymentId });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ─── Disconnect ───────────────────────────────────────────────────────────

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.user.username}`);
    });
  });
};

module.exports = { registerSocketHandlers };
