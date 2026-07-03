import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import styles from './PostCard.module.css';

export default function PostCard({ post: initialPost, onDelete }) {
  const { user } = useAuth();
  const [post, setPost] = useState(initialPost);
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(false);

  const isLiked = post.likes?.some((l) => (l._id || l) === user._id);
  const isOwn = post.author?._id === user._id;

  const handleLike = async () => {
    try {
      await api.post(`/posts/${post._id}/like`);
      setPost((p) => ({
        ...p,
        likes: isLiked
          ? p.likes.filter((l) => (l._id || l) !== user._id)
          : [...p.likes, user._id],
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const { data } = await api.post(`/posts/${post._id}/comment`, { text: commentText });
      setPost(data);
      setCommentText('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to comment');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await api.delete(`/posts/${post._id}`);
      onDelete?.(post._id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete');
    }
  };

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <Link to={`/profile/${post.author?._id}`} className={styles.author}>
          <div className={styles.avatar}>
            {post.author?.avatar ? (
              <img src={post.author.avatar} alt={post.author.username} />
            ) : (
              <div className={styles.avatarFallback}>
                {post.author?.username?.[0]?.toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <div className={styles.username}>{post.author?.username}</div>
            <div className={styles.time}>{timeAgo(post.createdAt)}</div>
          </div>
        </Link>
        {isOwn && (
          <button className={styles.deleteBtn} onClick={handleDelete}>✕</button>
        )}
      </div>

      <p className={styles.content}>{post.content}</p>

      {post.image && (
        <img src={post.image} alt="post" className={styles.postImage} />
      )}

      {post.movie && (
        <Link to={`/movies/${post.movie._id}`} className={styles.movieTag}>
          🎬 {post.movie.title}
        </Link>
      )}

      <div className={styles.actions}>
        <button
          className={`${styles.likeBtn} ${isLiked ? styles.liked : ''}`}
          onClick={handleLike}
        >
          ❤️ {post.likes?.length || 0}
        </button>
        <button
          className={styles.commentBtn}
          onClick={() => setShowComments((v) => !v)}
        >
          💬 {post.comments?.length || 0}
        </button>
      </div>

      {showComments && (
        <div className={styles.comments}>
          {post.comments?.map((c, i) => (
            <div key={i} className={styles.comment}>
              <Link to={`/profile/${c.user?._id}`} className={styles.commentUser}>
                {c.user?.username}
              </Link>
              <span className={styles.commentText}>{c.text}</span>
            </div>
          ))}
          <form onSubmit={handleComment} className={styles.commentForm}>
            <input
              className={styles.commentInput}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment…"
            />
            <button type="submit" className={styles.commentSubmit}>Post</button>
          </form>
        </div>
      )}
    </div>
  );
}
