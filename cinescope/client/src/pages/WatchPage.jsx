import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../api/axios';
import styles from './WatchPage.module.css';

export default function WatchPage() {
  const { paymentId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [showRating, setShowRating] = useState(false);
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingReview, setRatingReview] = useState('');
  const [rated, setRated] = useState(false);
  const [hasPaid, setHasPaid] = useState(false);

  const videoRef = useRef(null);
  const commentsEndRef = useRef(null);
  const isHost = useRef(false);

  useEffect(() => {
    api.get(`/payments/${paymentId}`)
      .then(({ data }) => {
        setPayment(data);
        const participant = data.participants?.find(
          (p) => p.user?._id === user._id || p.user === user._id
        );
        setHasPaid(participant?.status === 'paid');
        isHost.current = data.group?.host === user._id;
      })
      .catch(() => navigate('/groups'))
      .finally(() => setLoading(false));
  }, [paymentId, user._id, navigate]);

  // Socket: join watch room and listen for events
  useEffect(() => {
    if (!socket || !payment) return;
    const session = payment.watchSessionId;

    socket.emit('watch:join', { watchSessionId: session });

    const onComment = (comment) => {
      setComments((prev) => [...prev, comment]);
    };

    const onPlayback = (state) => {
      if (!videoRef.current || isHost.current) return;
      if (Math.abs(videoRef.current.currentTime - state.currentTime) > 2) {
        videoRef.current.currentTime = state.currentTime;
      }
      if (state.playing && videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      } else if (!state.playing && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };

    const onEnd = () => {
      setShowRating(true);
    };

    socket.on('watch:comment', onComment);
    socket.on('watch:playbackState', onPlayback);
    socket.on('watch:end', onEnd);

    return () => {
      socket.off('watch:comment', onComment);
      socket.off('watch:playbackState', onPlayback);
      socket.off('watch:end', onEnd);
    };
  }, [socket, payment]);

  // Auto-scroll comments
  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  // Host: broadcast playback events
  const handlePlay = () => {
    if (!isHost.current || !socket || !payment) return;
    socket.emit('watch:playbackState', {
      watchSessionId: payment.watchSessionId,
      state: { playing: true, currentTime: videoRef.current?.currentTime || 0 },
    });
  };

  const handlePause = () => {
    if (!isHost.current || !socket || !payment) return;
    socket.emit('watch:playbackState', {
      watchSessionId: payment.watchSessionId,
      state: { playing: false, currentTime: videoRef.current?.currentTime || 0 },
    });
  };

  const handleEndSession = () => {
    if (!isHost.current || !socket || !payment) return;
    socket.emit('watch:end', { watchSessionId: payment.watchSessionId, paymentId });
    setShowRating(true);
  };

  const sendComment = (e) => {
    e.preventDefault();
    if (!commentText.trim() || !socket || !payment) return;
    socket.emit('watch:comment', {
      paymentId,
      watchSessionId: payment.watchSessionId,
      text: commentText.trim(),
      videoTimestamp: videoRef.current?.currentTime || 0,
    });
    setCommentText('');
  };

  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    if (ratingScore < 1) return;
    try {
      await api.post('/ratings', {
        movieId: payment.movie?._id,
        groupId: payment.group?._id || payment.group,
        score: ratingScore,
        review: ratingReview,
      });
      setRated(true);
      setShowRating(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit rating');
    }
  };

  if (loading) return <div className={styles.loading}>Loading watch session…</div>;

  if (!hasPaid) {
    return (
      <div className={styles.blocked}>
        <h2>Payment Required</h2>
        <p>You need to complete your payment to access this watch session.</p>
        <button className={styles.btn} onClick={() => navigate(`/groups/${payment?.group?._id || payment?.group}`)}>
          Go to Group
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Video player */}
      <div className={styles.playerArea}>
        <video
          ref={videoRef}
          className={styles.video}
          src={payment?.movie?.videoUrl}
          controls={isHost.current}
          onPlay={handlePlay}
          onPause={handlePause}
          poster={payment?.movie?.poster}
        />
        <div className={styles.movieTitle}>
          {payment?.movie?.title}
        </div>
        {isHost.current && (
          <button className={styles.endBtn} onClick={handleEndSession}>
            ⏹ End Watch Session
          </button>
        )}
      </div>

      {/* Live comments */}
      <div className={styles.commentPanel}>
        <h3 className={styles.commentHeader}>💬 Live Comments</h3>
        <div className={styles.commentList}>
          {comments.map((c, i) => (
            <div key={i} className={styles.comment}>
              <span className={styles.commentUser}>{c.user?.username}</span>
              <span className={styles.commentText}>{c.text}</span>
              <span className={styles.commentTime}>
                {Math.floor(c.videoTimestamp / 60)}:{String(Math.floor(c.videoTimestamp % 60)).padStart(2, '0')}
              </span>
            </div>
          ))}
          <div ref={commentsEndRef} />
        </div>
        <form onSubmit={sendComment} className={styles.commentForm}>
          <input
            className={styles.commentInput}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Comment…"
          />
          <button type="submit" className={styles.commentSend} disabled={!commentText.trim()}>
            ↑
          </button>
        </form>
      </div>

      {/* Rating modal */}
      {showRating && !rated && (
        <div className={styles.ratingOverlay}>
          <div className={styles.ratingModal}>
            <h2>Rate the Movie</h2>
            <p>How would you rate <strong>{payment?.movie?.title}</strong>?</p>
            <div className={styles.stars}>
              {[1,2,3,4,5,6,7,8,9,10].map((s) => (
                <button
                  key={s}
                  className={`${styles.star} ${s <= ratingScore ? styles.starActive : ''}`}
                  onClick={() => setRatingScore(s)}
                  type="button"
                >
                  {s}
                </button>
              ))}
            </div>
            <textarea
              className={styles.reviewInput}
              value={ratingReview}
              onChange={(e) => setRatingReview(e.target.value)}
              placeholder="Write a review (optional)…"
              rows={3}
            />
            <div className={styles.ratingActions}>
              <button className={styles.skipBtn} onClick={() => setShowRating(false)}>
                Skip
              </button>
              <button
                className={styles.submitRatingBtn}
                onClick={handleRatingSubmit}
                disabled={ratingScore < 1}
              >
                Submit Rating
              </button>
            </div>
          </div>
        </div>
      )}

      {rated && (
        <div className={styles.ratedBanner}>
          ✅ Rating submitted! Your review has been shared to your profile and the group.
        </div>
      )}
    </div>
  );
}
