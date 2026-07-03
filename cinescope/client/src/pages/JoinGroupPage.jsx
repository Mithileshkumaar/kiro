import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import styles from './AuthPage.module.css';

export default function JoinGroupPage() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('joining'); // 'joining' | 'success' | 'error'
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.post(`/groups/join/${inviteCode}`)
      .then(({ data }) => {
        setStatus('success');
        setMessage(`You joined "${data.name}"!`);
        setTimeout(() => navigate(`/groups/${data._id}`), 1500);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Invalid or expired invite link');
      });
  }, [inviteCode, navigate]);

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>🎬 CineScope</div>
        {status === 'joining' && <p className={styles.subtitle}>Joining group…</p>}
        {status === 'success' && (
          <>
            <h1 className={styles.title}>Welcome! 🎉</h1>
            <p className={styles.subtitle}>{message} Redirecting…</p>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 className={styles.title}>Oops!</h1>
            <div className={styles.error}>{message}</div>
            <button className={styles.btn} onClick={() => navigate('/groups')}>
              Go to Groups
            </button>
          </>
        )}
      </div>
    </div>
  );
}
