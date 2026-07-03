import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../api/axios';
import PollCard from './PollCard';
import styles from './ChatBox.module.css';

export default function ChatBox({ groupId, groupHost }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState([]);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  // Load chat history
  useEffect(() => {
    api.get(`/chat/${groupId}`)
      .then(({ data }) => setMessages(data))
      .catch(console.error);
  }, [groupId]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;

    socket.emit('group:join', groupId);

    const onMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const onTyping = ({ userId, username }) => {
      if (userId === user._id) return;
      setTyping((prev) => (prev.includes(username) ? prev : [...prev, username]));
    };

    const onStopTyping = ({ userId }) => {
      setTyping((prev) => prev.filter((_, i) => i !== prev.indexOf(userId)));
    };

    const onPollUpdated = (updatedPoll) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.poll && (m.poll._id || m.poll) === updatedPoll._id
            ? { ...m, poll: updatedPoll }
            : m
        )
      );
    };

    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:stopTyping', onStopTyping);
    socket.on('poll:updated', onPollUpdated);
    socket.on('poll:closed', onPollUpdated);

    return () => {
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
      socket.off('chat:stopTyping', onStopTyping);
      socket.off('poll:updated', onPollUpdated);
      socket.off('poll:closed', onPollUpdated);
    };
  }, [socket, groupId, user._id]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    socket?.emit('chat:typing', { groupId });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket?.emit('chat:stopTyping', { groupId });
    }, 1500);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    socket?.emit('chat:stopTyping', { groupId });
    try {
      await api.post(`/chat/${groupId}`, { content: input.trim() });
      setInput('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={styles.chatBox}>
      <div className={styles.messages}>
        {messages.map((msg) => {
          const isOwn = msg.sender?._id === user._id;
          if (msg.type === 'system') {
            return (
              <div key={msg._id} className={styles.systemMsg}>
                {msg.content}
              </div>
            );
          }
          if (msg.type === 'poll') {
            return (
              <div key={msg._id} className={styles.pollMsg}>
                <PollCard
                  poll={msg.poll}
                  groupHost={groupHost}
                  onPollUpdate={(updated) => {
                    setMessages((prev) =>
                      prev.map((m) => (m._id === msg._id ? { ...m, poll: updated } : m))
                    );
                  }}
                />
              </div>
            );
          }
          if (msg.type === 'payment') {
            return (
              <div key={msg._id} className={styles.paymentMsg}>
                💳 {msg.content}
              </div>
            );
          }
          return (
            <div key={msg._id} className={`${styles.message} ${isOwn ? styles.own : styles.other}`}>
              {!isOwn && (
                <div className={styles.senderName}>{msg.sender?.username}</div>
              )}
              <div className={styles.bubble}>
                {msg.content}
                <span className={styles.time}>{formatTime(msg.createdAt)}</span>
              </div>
            </div>
          );
        })}
        {typing.length > 0 && (
          <div className={styles.typingIndicator}>
            {typing.join(', ')} {typing.length === 1 ? 'is' : 'are'} typing…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className={styles.inputRow}>
        <input
          className={styles.input}
          value={input}
          onChange={handleInputChange}
          placeholder="Type a message…"
          autoComplete="off"
        />
        <button type="submit" className={styles.sendBtn} disabled={sending || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
