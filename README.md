# Sohba

A warm, editorial friends and people directory built with React, Vite, Express, and persistent SQLite (`node:sqlite`).

## Requirements

- **Node.js** `>= 22.5.0` (tested on Node `22.23.5`)
- Uses Node's built-in `node:sqlite` (`DatabaseSync`) — no native compilation required.

## Quick Start

```bash
# 1. Install root (backend) dependencies
npm install

# 2. Install frontend dependencies
npm --prefix client install

# 3. Start both backend (port 5000) and frontend (port 5173) in development
npm run dev
```

Or build and serve everything from Express:

```bash
npm run build
npm start
```

The app will be served at `http://localhost:5000` (configurable via `PORT` in `.env`).

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Run Express API (`:5000`) and Vite client (`:5173`) concurrently |
| `npm run dev:server` | Run only the Express server |
| `npm run dev:client` | Run only the Vite dev server |
| `npm run build` | Build the React app to `client/dist` |
| `npm start` | Start the production Express server (serves `client/dist` if built) |
| `npm run seed` | Initialize database tables and seed sample accounts if empty |

## Demo Accounts

When the SQLite database (`server/data/sohba.db`) is empty on startup, Sohba automatically seeds 8 sample accounts (all using password `password123`):

- `nadia@sohba.app` / `password123` (starts with 3 friends and 4 others to discover)
- `karim@sohba.app`, `maya@sohba.app`, `omar@sohba.app`, `layla@sohba.app`, `tarek@sohba.app`, `hannah@sohba.app`, `david@sohba.app`

## Environment Variables

Optional `.env` at the repo root:

```env
PORT=5000
JWT_SECRET=replace-with-a-strong-random-secret
JWT_EXPIRES_IN=7d
DB_PATH=server/data/sohba.db
```

## API Reference

All protected routes require `Authorization: Bearer <token>`. Error responses return `{ "error": "..." }`.

Public user shape: `{ id, fullName, username, bio, location, avatarUrl, createdAt }`.  
`email` is returned **only** for the authenticated user on `/api/auth/*` endpoints.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check `{ ok: true, usersCount }` |
| `POST` | `/api/auth/signup` | Public | Register user (`fullName`, `username`, `email`, `password`, optional `bio`, `location`, `avatarUrl`) |
| `POST` | `/api/auth/login` | Public | Login with `identifier` (or `email`/`username`) + `password` |
| `GET` | `/api/auth/me` | Bearer | Current user profile + `friendsCount` |
| `PUT` | `/api/auth/profile` | Bearer | Update `fullName`, `bio`, `location`, and/or `avatarUrl` |
| `GET` | `/api/users/explore` | Bearer | List other users newest first (`?q=&filter=all\|friends\|discover`) |
| `GET` | `/api/users/:id` | Bearer | Detailed profile with `isFriend`, `friendsCount`, `mutualFriendsCount` |
| `GET` | `/api/friends` | Bearer | Current user's friends ordered by `friendsSince DESC` (`?q=`) |
| `POST` | `/api/friends/:friendId` | Bearer | Add a friend (idempotent) |
| `DELETE` | `/api/friends/:friendId` | Bearer | Remove a friend |
