import React, { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import styles from './PollCard.module.css';

export default function PollCard({ poll: initialPoll, groupHost, onPollUpdate }) {
  const { user } = useAuth();
  const [poll, setPoll] = useState(initialPoll);
  const [voting, setVoting] = useState(false);

  const totalVotes = poll.options.reduce((sum, o) => sum + o.votes.length, 0);

  const userVoteIndex = poll.options.findIndex((o) =>
    o.votes.some((v) => (v._id || v).toString() === user._id)
  );

  const handleVote = async (index) => {
    if (poll.status !== 'open' || voting) return;
    setVoting(true);
    try {
      const { data } = await api.post(`/polls/${poll._id}/vote`, { optionIndex: index });
      setPoll(data);
      onPollUpdate?.(data);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to vote');
    } finally {
      setVoting(false);
    }
  };

  const handleClose = async () => {
    const confirmed = window.confirm('Close this poll and confirm the result?');
    if (!confirmed) return;
    // For confirmation polls, ask if host wants to override
    let hostDecision = null;
    if (poll.type === 'confirmation') {
      const override = window.confirm('Click OK to confirm the watch session (Yes), Cancel to reject (No).');
      hostDecision = override;
    }

    // Find winning option by votes
    let resolvedOptionIndex = 0;
    let maxVotes = -1;
    poll.options.forEach((o, i) => {
      if (o.votes.length > maxVotes) {
        maxVotes = o.votes.length;
        resolvedOptionIndex = i;
      }
    });

    try {
      const { data } = await api.post(`/polls/${poll._id}/close`, {
        hostDecision,
        resolvedOptionIndex,
      });
      setPoll(data);
      onPollUpdate?.(data);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to close poll');
    }
  };

  const isHost = groupHost?.toString() === user._id;
  const isClosed = poll.status !== 'open';

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.type}>{poll.type.toUpperCase()} POLL</span>
        <span className={`${styles.status} ${isClosed ? styles.closed : styles.open}`}>
          {poll.status}
        </span>
      </div>
      <p className={styles.question}>{poll.question}</p>

      <div className={styles.options}>
        {poll.options.map((option, i) => {
          const pct = totalVotes > 0 ? Math.round((option.votes.length / totalVotes) * 100) : 0;
          const isVoted = userVoteIndex === i;
          return (
            <button
              key={i}
              className={`${styles.option} ${isVoted ? styles.voted : ''} ${isClosed ? styles.disabled : ''}`}
              onClick={() => handleVote(i)}
              disabled={isClosed || voting}
            >
              <div className={styles.optionBar} style={{ width: `${pct}%` }} />
              <span className={styles.optionLabel}>{option.label}</span>
              <span className={styles.optionPct}>{option.votes.length} votes ({pct}%)</span>
            </button>
          );
        })}
      </div>

      {isHost && !isClosed && (
        <button className={styles.closeBtn} onClick={handleClose}>
          Close Poll &amp; Confirm
        </button>
      )}

      {isClosed && poll.resolvedOptionIndex !== null && (
        <p className={styles.result}>
          ✅ Result: <strong>{poll.options[poll.resolvedOptionIndex]?.label}</strong>
          {poll.hostDecision !== null && ` (Host decision: ${poll.hostDecision ? 'Yes' : 'No'})`}
        </p>
      )}
    </div>
  );
}
