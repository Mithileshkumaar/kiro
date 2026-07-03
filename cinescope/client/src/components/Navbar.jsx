import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <nav className={styles.navbar}>
      <Link to="/" className={styles.brand}>
        🎬 CineScope
      </Link>

      <div className={styles.links}>
        <Link to="/" className={isActive('/') && location.pathname === '/' ? styles.active : ''}>
          Feed
        </Link>
        <Link to="/groups" className={isActive('/groups') ? styles.active : ''}>
          Groups
        </Link>
        <Link to="/movies" className={isActive('/movies') ? styles.active : ''}>
          Movies
        </Link>
      </div>

      <div className={styles.right}>
        <Link to={`/profile/${user?._id}`} className={styles.userBtn}>
          {user?.avatar ? (
            <img src={user.avatar} alt={user.username} className={styles.avatar} />
          ) : (
            <div className={styles.avatarFallback}>{user?.username?.[0]?.toUpperCase()}</div>
          )}
          <span>{user?.username}</span>
        </Link>
        <button onClick={handleLogout} className={styles.logoutBtn}>
          Logout
        </button>
      </div>
    </nav>
  );
}
