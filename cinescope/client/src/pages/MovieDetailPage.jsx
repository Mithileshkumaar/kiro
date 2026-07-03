import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import styles from './MovieDetailPage.module.css';

export default function MovieDetailPage() {
  const { movieId } = useParams();
  const [movie, setMovie] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/movies/${movieId}`),
      api.get(`/ratings/movie/${movieId}`),
    ])
      .then(([movieRes, ratingsRes]) => {
        setMovie(movieRes.data);
        setRatings(ratingsRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [movieId]);

  if (loading) return <div className={styles.loading}>Loading…</div>;
  if (!movie) return <div className={styles.loading}>Movie not found.</div>;

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.poster}>
          {movie.poster ? (
            <img src={movie.poster} alt={movie.title} />
          ) : (
            <div className={styles.posterFallback}>🎬</div>
          )}
        </div>
        <div className={styles.info}>
          <h1 className={styles.title}>{movie.title}</h1>
          <div className={styles.meta}>
            {movie.releaseYear && <span>{movie.releaseYear}</span>}
            <span>{movie.duration} min</span>
            <span>{movie.language}</span>
            {movie.averageRating > 0 && (
              <span className={styles.rating}>⭐ {movie.averageRating}/10 ({movie.totalRatings} ratings)</span>
            )}
          </div>
          <div className={styles.genres}>
            {movie.genre?.map((g) => (
              <span key={g} className={styles.genre}>{g}</span>
            ))}
          </div>
          <p className={styles.desc}>{movie.description}</p>
          <div className={styles.price}>
            💰 ₹{(movie.pricePerHead / 100).toFixed(2)} per person
          </div>
          <p className={styles.hint}>
            To watch this movie, create a poll in your group, confirm with your crew, and pay together!
          </p>
        </div>
      </div>

      {/* Ratings */}
      <div className={styles.ratingsSection}>
        <h2>Reviews ({ratings.length})</h2>
        {ratings.length === 0 ? (
          <p className={styles.noRatings}>No reviews yet. Be the first to watch and rate!</p>
        ) : (
          <div className={styles.ratingsList}>
            {ratings.map((r) => (
              <div key={r._id} className={styles.ratingCard}>
                <div className={styles.ratingHeader}>
                  <div className={styles.ratingUser}>
                    <div className={styles.ratingAvatar}>
                      {r.user?.avatar ? (
                        <img src={r.user.avatar} alt={r.user.username} />
                      ) : (
                        <div className={styles.ratingAvatarFallback}>
                          {r.user?.username?.[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span>{r.user?.username}</span>
                  </div>
                  <div className={styles.ratingScore}>⭐ {r.score}/10</div>
                </div>
                {r.review && <p className={styles.reviewText}>{r.review}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
