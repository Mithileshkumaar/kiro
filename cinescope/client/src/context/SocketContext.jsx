import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

// In production this points to your Render backend URL, locally it uses the Vite proxy
const SERVER_URL = import.meta.env.VITE_API_URL || '';

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    socketRef.current = io(SERVER_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current.on('connect', () => setConnected(true));
    socketRef.current.on('disconnect', () => setConnected(false));

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const reconnect = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      socketRef.current?.disconnect();
      return;
    }
    socketRef.current?.disconnect();
    socketRef.current = io(SERVER_URL, {
      auth: { token },
      transports: ['websocket'],
    });
    socketRef.current.on('connect', () => setConnected(true));
    socketRef.current.on('disconnect', () => setConnected(false));
  };

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, reconnect }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
