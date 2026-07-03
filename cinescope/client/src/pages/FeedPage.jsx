import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import PostCard from '../components/PostCard';
import styles from './FeedPage.module.css';

export default function FeedPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);

  const fetchFeed = async () => {
    try {
      const { data } = await api.get('/posts');
      setPosts(data.posts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!newPost.trim()) return;
    setPosting(true);
    try {
      const { data } = await api.post('/posts', { content: newPost.trim() });
      setPosts((prev) => [data, ...prev]);
      setNewPost('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to post');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  return (
    <div className={styles.page}>
      <div className={styles.feed}>
        {/* Compose box */}
        <div className={styles.compose}>
          <div className={styles.composeAvatar}>
            {user?.avatar ? (
              <img src={user.avatar} alt={user.username} />
            ) : (
              <div className={styles.avatarFallback}>{user?.username?.[0]?.toUpperCase()}</div>
            )}
          </div>
          <form onSubmit={handlePost} className={styles.composeForm}>
            <textarea
              className={styles.composeInput}
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder={`What are you watching, ${user?.username}?`}
              rows={3}
            />
            <div className={styles.composeActions}>
              <span className={styles.charCount}>{newPost.length}/2000</span>
              <button
                type="submit"
                className={styles.postBtn}
                disabled={posting || !newPost.trim() || newPost.length > 2000}
              >
                {posting ? 'Posting…' : 'Post'}
              </button>
            </div>
          </form>
        </div>

        {/* Feed */}
        {loading ? (
          <div className={styles.loading}>Loading feed…</div>
        ) : posts.length === 0 ? (
          <div className={styles.empty}>
            <p>No posts yet. Start by sharing something!</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post._id} post={post} onDelete={handleDelete} />
          ))
        )}
      </div>
    </div>
  );
}
