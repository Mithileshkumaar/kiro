# CineScope 🎬

A social media platform for cinema lovers — watch movies together in sync, chat with your crew, vote on what to watch, and share your reviews.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, React Router v6, Vite, CSS Modules |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Payments | Stripe |
| Real-time | Socket.io (chat, polls, synced playback) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- [MongoDB](https://www.mongodb.com/) running locally or a MongoDB Atlas URI
- A [Stripe](https://stripe.com/) account (test keys are fine)

---

## Project Structure

```
cinescope/
├── server/          # Express backend
│   ├── src/
│   │   ├── index.js
│   │   ├── middleware/auth.js
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # REST API routes
│   │   └── socket/          # Socket.io handlers
│   ├── .env.example
│   └── package.json
│
└── client/          # React frontend
    ├── src/
    │   ├── App.jsx
    │   ├── api/             # Axios instance
    │   ├── context/         # Auth + Socket contexts
    │   ├── components/      # Reusable UI components
    │   └── pages/           # Route pages
    ├── index.html
    └── package.json
```

---

## Setup

### 1. Install dependencies

```bash
# Backend
cd cinescope/server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure the backend

```bash
cd cinescope/server
copy .env.example .env
```

Edit `.env`:

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/cinescope
JWT_SECRET=pick_a_strong_secret
JWT_EXPIRES_IN=7d
STRIPE_SECRET_KEY=sk_test_...
CLIENT_URL=http://localhost:3000
```

### 3. Run the backend

```bash
cd cinescope/server
npm run dev      # uses nodemon (auto-restart)
# or
npm start
```

### 4. Run the frontend

```bash
cd cinescope/client
npm run dev
```

Open **http://localhost:3000**

---

## Key Features

### Authentication
- Register / Login with email + password
- JWT stored in localStorage, auto-attached via Axios interceptor

### Groups
- Create a group, get a unique invite link
- Share the link via WhatsApp, SMS, email, or any platform
- Join via invite link → instantly added to the group

### Chat
- Real-time group chat powered by Socket.io
- Typing indicators
- Supports text, poll, payment, and system messages

### Polls (3 types)
| Type | Purpose |
|---|---|
| Movie Poll | Vote on which movie to watch |
| Timing Poll | Vote on the screening time |
| Confirmation Poll | Yes/No — who's joining? |

- Host can close a poll and override the majority vote
- Poll results shown live with vote percentages

### Payments
- Host creates a payment session after the poll is confirmed
- Price-per-head set from the movie catalog
- Each participant pays via Stripe
- Only paid participants get access to the watch session

### Synchronized Watch
- Video player synced across all participants via Socket.io
- Host controls play/pause — all viewers follow
- Live comments appear in real-time alongside the video
- Comments are timestamped to playback position

### Ratings
- After the watch session ends, a rating prompt appears
- Score 1–10 + optional written review
- Rating is saved to the user's profile and shared in the group chat

### Social Feed
- Post thoughts, reactions, and movie recommendations
- Like and comment on posts
- Feed shows your posts and your friends' posts

---

## Adding Movies (Quick Start)

Use this API call to seed a movie (with your JWT token):

```bash
curl -X POST http://localhost:5000/api/movies \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "Inception",
    "description": "A thief who steals corporate secrets through dreams.",
    "genre": ["Sci-Fi", "Thriller"],
    "language": "English",
    "duration": 148,
    "releaseYear": 2010,
    "videoUrl": "https://your-cdn.com/inception.mp4",
    "pricePerHead": 299
  }'
```

`pricePerHead` is in the smallest currency unit (paise for INR, cents for USD).
