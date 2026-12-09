# Blogify

[![CI](https://github.com/SabirAli9119/BlogApplication/actions/workflows/ci.yml/badge.svg)](https://github.com/SabirAli9119/BlogApplication/actions/workflows/ci.yml)

A Medium-style blogging platform. Writers publish articles, readers follow, like, comment and bookmark, and admins moderate with a full audit trail.

**Status:** the backend (API, real-time notifications, tests, docs, deployment guide) is complete. The React frontend is in progress.

## Features

- **Accounts:** multi-step registration, email verification, login with secure cookies, password reset, sessions per device, account deletion with a recovery window
- **Writing:** drafts, autosave, scheduling, cover and inline images, SEO fields, unpublish and republish
- **Reading:** search with suggestions, categories, trending, featured and recommended posts, related posts, reading history
- **Social:** follow and unfollow, likes, nested comments, bookmarks, real-time notifications (Socket.IO)
- **Dashboard:** per-user and per-article analytics (views, likes, comments over time)
- **Privacy:** granular privacy settings, opt-in location sharing with rounded coordinates and automatic expiry
- **Admin:** user management, role and permission editor, post moderation, reports and appeals, announcements, activity logs, login history, an immutable audit log, a location dashboard
- **Security:** see [Security](#security)

## Tech stack

Node.js 22, Express 5, MongoDB with Mongoose, JWT in HTTP-only cookies, Socket.IO, Zod validation, Cloudinary, Nodemailer, Jest and Supertest. Frontend (in progress): React and Vite.

## How the backend is organised

```
Request → rate limit → origin guard → sanitize → route → auth → permission check
        → validate (Zod) → controller → service → model (MongoDB)
```

```
BlogApplication/
├── backend/
│   ├── src/
│   │   ├── config/        settings, database, CORS, Cloudinary, Socket.IO, production checks
│   │   ├── constants/     roles, permissions, event names
│   │   ├── controllers/   thin request handlers
│   │   ├── docs/          OpenAPI description of every endpoint
│   │   ├── jobs/          scheduled publishing, suspensions, data retention, image sweep
│   │   ├── middleware/    auth, permissions, validation, rate limits, origin guard, uploads
│   │   ├── models/        21 Mongoose models plus extra indexes
│   │   ├── routes/        one router per area
│   │   ├── scripts/       seeds, admin creation, check scripts, perf and smoke checks
│   │   ├── services/      business logic
│   │   ├── tests/         Jest + Supertest suites
│   │   ├── utils/
│   │   └── validators/    Zod schemas
│   ├── Dockerfile
│   └── .env.example
├── frontend/              React app (in progress)
├── docs/                  DEPLOYMENT.md, openapi.json
├── .github/workflows/     CI
├── docker-compose.yml
└── SECURITY.md
```

## Getting started

You need Node.js 22 or newer and MongoDB (local, or a free Atlas cluster).

```bash
git clone https://github.com/SabirAli9119/BlogApplication.git
cd BlogApplication/backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Open `.env` and set at least `MONGO_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Prepare the database once, then start the server:

```bash
npm run db:indexes
npm run seed:roles
npm run seed:categories
npm run dev
```

Create the first admin by setting environment variables for one command (bash shown; in PowerShell use `$env:ADMIN_EMAIL = "..."`):

```bash
ADMIN_EMAIL=you@example.com ADMIN_USERNAME=admin ADMIN_FIRST_NAME=Ada ADMIN_LAST_NAME=Admin \
ADMIN_DOB=1999-05-20 ADMIN_PASSWORD='a-strong-password-1!' npm run create:admin
```

The API runs at `http://localhost:5000/api`. Check it with `GET /api/health`.

### With Docker

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

This starts the API and a MongoDB container together. Run the seeds inside the container with `docker compose exec api npm run seed:roles`.

## API documentation

With the server running in development, open **http://localhost:5000/api/docs** for the interactive docs. Log in with *Try it out* on `POST /auth/login`, then call any endpoint.

- Raw OpenAPI file: `GET /api/docs/openapi.json`, or run `npm run docs:export` to write `docs/openapi.json` for Postman or Insomnia.
- In production the docs are off unless you set `ENABLE_API_DOCS=true`.

Conventions:

- **Success:** `{ "success": true, "message": "...", "data": ..., "meta": ... }`. Lists include `meta.total`, `page`, `limit`, `totalPages`, `hasNext`, `hasPrev`.
- **Errors:** `{ "success": false, "message": "...", "code": "...", "details": [...] }`. Validation errors use status 422 with one entry per bad field.
- **Auth:** HTTP-only cookies. `POST /auth/refresh` rotates the refresh token.
- **Writes** must come from the allowed frontend origin; other websites get `403 ORIGIN_NOT_ALLOWED`.

## Scripts

Run from the `backend` folder.

| Script | What it does |
|---|---|
| `npm run dev` | Start with auto-restart (development) |
| `npm start` | Start for production |
| `npm test` | Run all Jest suites against temporary databases |
| `npm run db:indexes` | Create the performance indexes (safe to repeat) |
| `npm run seed:roles` | Create the default roles and permissions |
| `npm run seed:categories` | Create the starter categories |
| `npm run create:admin` | Create or promote the first super admin (uses `ADMIN_*` variables) |
| `npm run check:models` | Live check: models and indexes |
| `npm run check:auth` | Live check: registration, login, tokens |
| `npm run check:blogs` | Live check: listing and search |
| `npm run check:crud` | Live check: writing and editing posts |
| `npm run check:social` | Live check: likes, comments, bookmarks |
| `npm run check:users` | Live check: profiles and following |
| `npm run check:dashboard` | Live check: analytics |
| `npm run check:admin` | Live check: admin tools and permissions |
| `npm run check:content` | Live check: admin content moderation |
| `npm run check:reports` | Live check: reports and appeals |
| `npm run check:privacy` | Live check: privacy and location |
| `npm run check:security` | Live check: security pages and logs |
| `npm run check:realtime` | Live check: Socket.IO notifications |
| `npm run check:all` | All the live checks in a row |
| `npm run check:perf` | Query performance against a throw-away database |
| `npm run audit:prod` | Scan production dependencies for known vulnerabilities |
| `npm run smoke -- <url>` | Check a running or deployed server (`--docs` also checks the docs page) |
| `npm run docs:export` | Write `docs/openapi.json` |
| `npm run seed:demo` | Create demo authors, posts, comments and follows through the API (development only) and print a compatibility report |
| `npm run check:editor` | Live check: the endpoints the story editor uses, and what they answer |
| `npm run check:dashboard-ui` | Live check: the dashboard, bookmarks, history and notification endpoints, plus live socket events |
| `npm run check:settings` | Live check: the settings, privacy, security and location endpoints |
| `npm run check:admin-ui` | Live check: the endpoints the admin screens use (needs your admin login in two variables) |


The `check:*` scripts talk to a **running** server and create temporary users. Run them against your local server only, never against production.

## Testing

- `npm test` runs the Jest and Supertest suites. Each file builds its own temporary database and deletes it afterwards.
- A docs test fails if an endpoint is missing from the API docs (or documented but missing), if `.env.example` lacks a setting, or if this README misses a script.
- GitHub Actions runs the tests and a dependency audit on every push and pull request.

## Security

- Passwords hashed with bcrypt. Access tokens last 15 minutes. Refresh tokens are opaque, stored only as keyed hashes, rotated on each use, with reuse detection.
- HTTP-only cookies, `SameSite=Strict` in production. Cross-site write protection through an origin guard, plus a strict CORS allow-list.
- Account lockout, layered rate limits, and a login history with suspicious-sign-in flags.
- Zod validation on every input, HTML sanitising for posts, plain-text cleaning elsewhere, and removal of prototype-pollution keys.
- Role-based permissions with a role-rank rule. Admin actions need a reason and are written to an immutable audit log. Admins see masked IPs unless they hold the location permission.
- Location data is opt-in, rounded, capped and automatically deleted.
- Production refuses to start with unsafe settings (placeholder or short secrets, non-https URLs, weak hashing rounds).

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for a step-by-step guide covering MongoDB Atlas, Cloudinary, email, Render, Docker, scaling and a production checklist.

## Roadmap

1. Frontend setup, routing, API client, auth context
2. Authentication screens
3. Public site: home, search, post page, profiles
4. Writing: editor, autosave, scheduling
5. User dashboard and notification bell
6. Settings: profile, privacy, security
7. Admin dashboard
8. Polish, accessibility, tests, production build

## Author

Built by Sabir Ali.