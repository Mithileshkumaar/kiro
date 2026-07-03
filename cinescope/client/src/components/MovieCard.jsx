import React from 'react';
import { Link } from 'react-router-dom';
import styles from './MovieCard.module.css';

export default function MovieCard({ movie }) {
  return (
    <Link to={`/movies/${movie._id}`} className={styles.card}>
      <div className={styles.poster}>
        {movie.poster ? (
          <img src={movie.poster} alt={movie.title} />
        ) : (
          <div className={styles.posterFallback}>🎬</div>
        )}
        <div className={styles.price}>
          ₹{(movie.pricePerHead / 100).toFixed(2)}/head
        </div>
      </div>
      <div className={styles.info}>
        <h3 className={styles.title}>{movie.title}</h3>
        <div className={styles.meta}>
          <span>{movie.releaseYear}</span>
          <span>{movie.duration} min</span>
          {movie.averageRating > 0 && (
            <span className={styles.rating}>⭐ {movie.averageRating}/10</span>
          )}
        </div>
        <div className={styles.genres}>
          {movie.genre?.map((g) => (
            <span key={g} className={styles.genre}>{g}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
