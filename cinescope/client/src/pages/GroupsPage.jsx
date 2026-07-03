import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import styles from './GroupsPage.module.css';

export default function GroupsPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.get('/groups')
      .then(({ data }) => setGroups(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post('/groups', form);
      setGroups((prev) => [data, ...prev]);
      setShowCreate(false);
      setForm({ name: '', description: '' });
      navigate(`/groups/${data._id}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  const copyInviteLink = (inviteCode) => {
    const link = `${window.location.origin}/join/${inviteCode}`;
    navigator.clipboard.writeText(link);
    alert('Invite link copied to clipboard!');
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Your Groups</h1>
        <button className={styles.createBtn} onClick={() => setShowCreate(!showCreate)}>
          + New Group
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className={styles.createForm}>
          <h2>Create a Group</h2>
          <input
            className={styles.input}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Group name"
            required
          />
          <textarea
            className={styles.textarea}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
            rows={2}
          />
          <div className={styles.formActions}>
            <button type="button" className={styles.cancelBtn} onClick={() => setShowCreate(false)}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn} disabled={creating}>
              {creating ? 'Creating…' : 'Create Group'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className={styles.loading}>Loading groups…</div>
      ) : groups.length === 0 ? (
        <div className={styles.empty}>
          <p>You're not in any groups yet.</p>
          <p>Create one or join via an invite link!</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {groups.map((group) => (
            <div key={group._id} className={styles.card}>
              <Link to={`/groups/${group._id}`} className={styles.cardLink}>
                <div className={styles.cardAvatar}>
                  {group.avatar ? (
                    <img src={group.avatar} alt={group.name} />
                  ) : (
                    <div className={styles.cardAvatarFallback}>
                      {group.name[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <div className={styles.cardInfo}>
                  <h3>{group.name}</h3>
                  <p>{group.members?.length} member{group.members?.length !== 1 ? 's' : ''}</p>
                  {group.description && <p className={styles.desc}>{group.description}</p>}
                </div>
              </Link>
              <button
                className={styles.inviteBtn}
                onClick={() => copyInviteLink(group.inviteCode)}
                title="Copy invite link"
              >
                🔗 Invite
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
