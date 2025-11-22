# Twitter Clone

A simple Twitter-like app with Google OAuth login, Node.js/Express backend, MongoDB (Mongoose), and a vanilla HTML/JS frontend. TailwindCSS is used for styling.

## Features
- Google Sign-In (OAuth 2.0)
- JWT-based session cookie
- Create posts, profiles, messages, notifications (basic flows)
- Clean frontend pages in `src/frontend`
- MongoDB models via Mongoose

## Tech Stack
- Node.js, Express
- MongoDB, Mongoose
- Google Auth Library
- JWT
- TailwindCSS

## Project Structure
- `src/main.js` — App entry/server
- `src/backend/controllers/` — Controllers (e.g. `googleController.js`)
- `src/backend/Routes/` — API routes and middleware
- `src/backend/Routes/Models/` — Mongoose schemas
- `src/frontend/` — Static pages and JS

## Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

## Environment Variables
Create a `.env` file in the project root (already gitignored):

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/twitter_clone

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback

JWT_SECRET=your_jwt_secret
```

Notes:
- Rotate `GOOGLE_CLIENT_SECRET` if it was ever exposed.
- Never commit the `.env` file.

## Install & Run
Install dependencies:

```bash
npm install
```

Run the dev server with auto-restart:

```bash
npm run dev
```

Run in production mode:

```bash
npm start
```

Build TailwindCSS (watch mode):

```bash
npm run build
```

Open the app:
- Backend listens on `http://localhost:3000`
- Frontend pages are served from `src/frontend` by the Express server

## Google OAuth Flow
- `GET /auth/google` — Redirects to Google login
- `GET /auth/google/callback` — Handles Google callback, creates/updates user, sets `session_token`

Ensure OAuth consent screen and redirect URI are configured in Google Cloud Console.

## Scripts
- `npm run dev` — Nodemon server
- `npm start` — Node server
- `npm run build` — Tailwind build (watch)

## Security
- Secrets must be in `.env` only
- GitHub Push Protection is enabled; remove secrets from history before pushing

## License
ISC
