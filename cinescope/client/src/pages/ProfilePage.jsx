import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import PostCard from '../components/PostCard';
import styles from './ProfilePage.module.css';

export default function ProfilePage() {
  const { userId } = useParams();
  const { user: currentUser, updateProfile } = useAuth();
  const isOwnProfile = userId === currentUser._id;

  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');

  // Edit state
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', bio: '', avatar: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/auth/me`).then((r) => (isOwnProfile ? r.data : null)),
      api.get(`/posts/user/${userId}`),
      api.get(`/ratings/user/${userId}`),
    ])
      .then(([me, postsRes, ratingsRes]) => {
        setProfileUser(isOwnProfile ? me : { _id: userId, username: '…', avatar: '' });
        setPosts(postsRes.data);
        setRatings(ratingsRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userId, isOwnProfile]);

  // Use currentUser data for own profile
  useEffect(() => {
    if (isOwnProfile) {
      setProfileUser(currentUser);
      setEditForm({ username: currentUser.username, bio: currentUser.bio || '', avatar: currentUser.avatar || '' });
    }
  }, [currentUser, isOwnProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(editForm);
      setEditing(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  if (loading) return <div className={styles.loading}>Loading profile…</div>;

  const displayUser = isOwnProfile ? currentUser : profileUser;

  return (
    <div className={styles.page}>
      {/* Profile header */}
      <div className={styles.header}>
        <div className={styles.avatarWrap}>
          {displayUser?.avatar ? (
            <img src={displayUser.avatar} alt={displayUser.username} className={styles.avatar} />
          ) : (
            <div className={styles.avatarFallback}>
              {displayUser?.username?.[0]?.toUpperCase()}
            </div>
          )}
        </div>
        <div className={styles.userInfo}>
          <h1 className={styles.username}>{displayUser?.username}</h1>
          {displayUser?.bio && <p className={styles.bio}>{displayUser.bio}</p>}
          <div className={styles.stats}>
            <span><strong>{posts.length}</strong> posts</span>
            <span><strong>{ratings.length}</strong> ratings</span>
          </div>
        </div>
        {isOwnProfile && !editing && (
          <button className={styles.editBtn} onClick={() => setEditing(true)}>
            Edit Profile
          </button>
        )}
      </div>

      {/* Edit form */}
      {editing && isOwnProfile && (
        <form onSubmit={handleSave} className={styles.editForm}>
          <h2>Edit Profile</h2>
          <div className={styles.field}>
            <label>Username</label>
            <input
              className={styles.input}
              value={editForm.username}
              onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
            />
          </div>
          <div className={styles.field}>
            <label>Bio</label>
            <textarea
              className={styles.textarea}
              value={editForm.bio}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              rows={3}
              maxLength={500}
            />
          </div>
          <div className={styles.field}>
            <label>Avatar URL</label>
            <input
              className={styles.input}
              value={editForm.avatar}
              onChange={(e) => setEditForm({ ...editForm, avatar: e.target.value })}
              placeholder="https://…"
            />
          </div>
          <div className={styles.editActions}>
            <button type="button" className={styles.cancelBtn} onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="submit" className={styles.saveBtn} disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'posts' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('posts')}
        >
          Posts ({posts.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'ratings' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('ratings')}
        >
          Ratings ({ratings.length})
        </button>
      </div>

      {/* Tab content */}
      {activeTab === 'posts' && (
        <div className={styles.tabContent}>
          {posts.length === 0 ? (
            <p className={styles.empty}>No posts yet.</p>
          ) : (
            posts.map((post) => (
              <PostCard key={post._id} post={post} onDelete={handleDeletePost} />
            ))
          )}
        </div>
      )}

      {activeTab === 'ratings' && (
        <div className={styles.tabContent}>
          {ratings.length === 0 ? (
            <p className={styles.empty}>No ratings yet.</p>
          ) : (
            <div className={styles.ratingsList}>
              {ratings.map((r) => (
                <div key={r._id} className={styles.ratingItem}>
                  <div className={styles.ratingPoster}>
                    {r.movie?.poster ? (
                      <img src={r.movie.poster} alt={r.movie.title} />
                    ) : (
                      <div className={styles.ratingPosterFallback}>🎬</div>
                    )}
                  </div>
                  <div className={styles.ratingInfo}>
                    <div className={styles.ratingTitle}>{r.movie?.title}</div>
                    <div className={styles.ratingScore}>⭐ {r.score}/10</div>
                    {r.review && <p className={styles.ratingReview}>{r.review}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
