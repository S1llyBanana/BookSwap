# BookSwap

Web platform for free exchange of textbooks and notes between university students.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Vue.js 3 (CDN) + Tailwind CSS (CDN) |
| Backend | Node.js + Express |
| Database | Firebase Firestore |
| Auth | JWT + bcryptjs |
| Deploy | Railway |

## Prerequisites

- Node.js 18+
- Firebase project with Firestore enabled
- `serviceAccountKey.json` in project root

## Installation

```bash
git clone https://github.com/your-repo/bookswap
cd bookswap
npm install
```

## Configuration

Create `.env` in project root:

```env
JWT_SECRET=your_jwt_secret
PORT=3000
```

Place your Firebase service account key at `./serviceAccountKey.json`.

## Running

```bash
# Development
node server/index.js

# Seed test data
node db/seed.js
```

App will be available at `http://localhost:3000`.

## Project Structure

```
bookswap/
├── server/
│   ├── index.js          # Express server + API routes
│   ├── db.js             # Firebase Admin SDK init
│   └── models/
│       ├── Auth.js       # Registration, login, JWT
│       ├── Listing.js    # Listings CRUD
│       ├── Request.js    # Book request logic
│       ├── Review.js     # Reviews & rating
│       └── User.js       # Users
├── public/
│   ├── index.html        # Screen 1 — Home
│   ├── pages/
│   │   ├── search.html   # Screen 2 — Search
│   │   ├── listing.html  # Screen 3 — Listing detail
│   │   ├── post.html     # Screen 5 — Post listing
│   │   └── profile.html  # Screen 6 — Profile
│   ├── js/
│   │   └── app.js        # Vue logic, API calls, auth helpers
│   └── css/
│       └── style.css
├── db/
│   └── seed.js
├── serviceAccountKey.json
└── package.json
```

## API

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register | — |
| POST | `/api/auth/login` | Login | — |
| GET | `/api/auth/me` | Current user | ✅ |
| GET | `/api/listings` | List with filters | — |
| GET | `/api/listings/:id` | Single listing + owner | — |
| POST | `/api/listings` | Create listing | ✅ |
| PATCH | `/api/listings/:id/status` | Update status | ✅ |
| GET | `/api/users/:id/listings` | User's listings | — |
| POST | `/api/requests` | Submit request | ✅ |
| GET | `/api/requests/incoming` | Incoming requests (owner) | ✅ |
| GET | `/api/requests/my` | My requests | ✅ |
| PATCH | `/api/requests/:id` | Accept / decline request | ✅ |
| POST | `/api/reviews` | Leave review | ✅ |
| GET | `/api/users/:id/reviews` | User reviews | — |

## Known Limitations

- No photo upload (requires Firebase Storage / S3)
- No real-time chat (replaced with request system)
- No pagination (MVP simplification)