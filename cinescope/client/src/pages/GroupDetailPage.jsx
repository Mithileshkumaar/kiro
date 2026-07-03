import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ChatBox from '../components/ChatBox';
import styles from './GroupDetailPage.module.css';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('chat');

  // Poll creation state
  const [showPollForm, setShowPollForm] = useState(false);
  const [pollType, setPollType] = useState('movie');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [selectedMovies, setSelectedMovies] = useState([]);
  const [creatingPoll, setCreatingPoll] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/groups/${groupId}`),
      api.get('/movies'),
    ])
      .then(([groupRes, moviesRes]) => {
        setGroup(groupRes.data);
        setMovies(moviesRes.data.movies || []);
      })
      .catch(() => navigate('/groups'))
      .finally(() => setLoading(false));
  }, [groupId, navigate]);

  const copyInviteLink = () => {
    const link = `${window.location.origin}/join/${group.inviteCode}`;
    navigator.clipboard.writeText(link);
    alert('Invite link copied! Share it via WhatsApp, SMS, or any platform.');
  };

  const handleLeave = async () => {
    if (!window.confirm('Leave this group?')) return;
    try {
      await api.delete(`/groups/${groupId}/leave`);
      navigate('/groups');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to leave group');
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    setCreatingPoll(true);

    let options;
    if (pollType === 'movie') {
      options = selectedMovies.map((m) => ({ label: m.title, movieId: m._id }));
    } else if (pollType === 'confirmation') {
      options = [{ label: 'Yes ✅' }, { label: 'No ❌' }];
    } else {
      options = pollOptions.filter((o) => o.trim()).map((o) => ({ label: o }));
    }

    try {
      await api.post(`/polls/${groupId}`, {
        type: pollType,
        question: pollQuestion,
        options,
      });
      setShowPollForm(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      setSelectedMovies([]);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create poll');
    } finally {
      setCreatingPoll(false);
    }
  };

  const isHost = group?.host?._id === user._id;

  if (loading) return <div className={styles.loading}>Loading group…</div>;
  if (!group) return null;

  return (
    <div className={styles.page}>
      <div className={styles.sidebar}>
        {/* Group header */}
        <div className={styles.groupHeader}>
          <div className={styles.groupAvatar}>
            {group.avatar ? (
              <img src={group.avatar} alt={group.name} />
            ) : (
              <div className={styles.groupAvatarFallback}>{group.name[0].toUpperCase()}</div>
            )}
          </div>
          <div>
            <h2 className={styles.groupName}>{group.name}</h2>
            <p className={styles.groupMeta}>{group.members?.length} members</p>
          </div>
        </div>

        {group.description && (
          <p className={styles.groupDesc}>{group.description}</p>
        )}

        {/* Members */}
        <div className={styles.section}>
          <h3>Members</h3>
          <div className={styles.memberList}>
            {group.members?.map((m) => (
              <div key={m._id} className={styles.member}>
                <div className={styles.memberAvatar}>
                  {m.avatar ? (
                    <img src={m.avatar} alt={m.username} />
                  ) : (
                    <div className={styles.memberAvatarFallback}>{m.username[0].toUpperCase()}</div>
                  )}
                </div>
                <span>{m.username}</span>
                {m._id === group.host?._id && <span className={styles.hostBadge}>Host</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className={styles.actions}>
          <button className={styles.inviteBtn} onClick={copyInviteLink}>
            🔗 Share Invite Link
          </button>
          {isHost && (
            <button className={styles.pollBtn} onClick={() => setShowPollForm(!showPollForm)}>
              📊 Create Poll
            </button>
          )}
          <button className={styles.leaveBtn} onClick={handleLeave}>
            Leave Group
          </button>
        </div>

        {/* Poll creation form */}
        {showPollForm && isHost && (
          <form onSubmit={handleCreatePoll} className={styles.pollForm}>
            <h3>Create Poll</h3>
            <select
              className={styles.select}
              value={pollType}
              onChange={(e) => setPollType(e.target.value)}
            >
              <option value="movie">🎬 Movie Vote</option>
              <option value="timing">🕐 Timing Vote</option>
              <option value="confirmation">✅ Confirmation (Yes/No)</option>
            </select>
            <input
              className={styles.input}
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Poll question…"
              required
            />

            {pollType === 'movie' && (
              <div className={styles.moviePicker}>
                <p className={styles.hint}>Select movies to include:</p>
                <div className={styles.movieCheckList}>
                  {movies.map((m) => (
                    <label key={m._id} className={styles.movieCheck}>
                      <input
                        type="checkbox"
                        checked={selectedMovies.some((s) => s._id === m._id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedMovies((prev) => [...prev, m]);
                          else setSelectedMovies((prev) => prev.filter((s) => s._id !== m._id));
                        }}
                      />
                      {m.title}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {pollType === 'timing' && (
              <div>
                {pollOptions.map((opt, i) => (
                  <input
                    key={i}
                    className={styles.input}
                    value={opt}
                    onChange={(e) => {
                      const updated = [...pollOptions];
                      updated[i] = e.target.value;
                      setPollOptions(updated);
                    }}
                    placeholder={`Option ${i + 1} (e.g. 7:00 PM)`}
                  />
                ))}
                <button
                  type="button"
                  className={styles.addOptionBtn}
                  onClick={() => setPollOptions([...pollOptions, ''])}
                >
                  + Add Option
                </button>
              </div>
            )}

            {pollType === 'confirmation' && (
              <p className={styles.hint}>This will create a Yes/No poll for group members.</p>
            )}

            <div className={styles.pollFormActions}>
              <button type="button" className={styles.cancelBtn} onClick={() => setShowPollForm(false)}>
                Cancel
              </button>
              <button type="submit" className={styles.submitBtn} disabled={creatingPoll}>
                {creatingPoll ? 'Creating…' : 'Create Poll'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Chat */}
      <div className={styles.chatArea}>
        <div className={styles.chatHeader}>
          <h3>Group Chat</h3>
        </div>
        <ChatBox groupId={groupId} groupHost={group.host?._id} />
      </div>
    </div>
  );
}
