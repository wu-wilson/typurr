## ⚡ Overview

[**Typurr**](https://typurr.dev) is a typing test where you collect cats. Sign in with Google and your daily tests earn kibble, which unlocks cats in the shop, and the cat you wear themes the site.

## 🔭 Architecture

```
┌─────────────────────────────────────────┐
│                 Browser                 │
│                                         │
│       ┌───────────┐  ┌─────────┐        │
│       │ React UI  │←→│ Zustand │        │
│       │(Tailwind) │  │  Store  │        │
│       └─────┬─────┘  └─────────┘        │
└─────────────┼───────────────────────────┘
              │ HTTPS
┌─────────────┴───────────┐    ┌──────────┐
│  Express API            │    │   Cron   │
│  /api/*                 │    │ (daily)  │
└────┬──────────────┬─────┘    └────┬─────┘
     │              │               │
┌────┴─────┐  ┌─────┴───────────────┴─────┐
│  Google  │  │          Postgres         │
│(ID token)│  │    (users, cats, tests)   │
└──────────┘  └───────────────────────────┘
```

## 🚀 Stack

#### Client

- React 19 (TS)
- Tailwind CSS v3
- Zustand
- React Router
- Vite 8

#### Server

- Express 5 (TS)
- pg + Zod
- google-auth-library
- express-rate-limit

#### Cron

- Node.js script
- pg driver

## 🛠️ Local Setup

#### 1. Clone the repository

```bash
git clone https://github.com/wu-wilson/typurr.git
cd typurr
```

#### 2. Set up Postgres (one-time)

```bash
brew install postgresql@18
brew link --force postgresql@18  # versioned formulas aren't put on PATH by default
brew services start postgresql@18
createdb typurr
```

#### 3. Launch the app

```bash
./launch.sh
```

The script installs dependencies on first run, applies `schema.sql` when the database is reachable, then starts the API server on port `3001` and the client on `http://localhost:5173`.

> Requires Node.js 26.

Without env files only a guest's test works. To sign in locally, set a Google web client id as `VITE_GOOGLE_CLIENT_ID` in `client/.env` and `GOOGLE_CLIENT_ID` in `server/.env`, with `http://localhost` and `http://localhost:5173` as its JavaScript origins.

`launch.sh` doesn't start the cron. To run it once: `cd cron && npm install && npm run build && npm start`.

## ☁️ Deployment

Deployed on [Railway](https://railway.app) as three services: the client ships as a static build (`typurr.dev`), the server runs as a separate API (`api.typurr.dev`), and the cron runs daily to delete expired sessions. DNS via [Cloudflare](https://www.cloudflare.com).

## ⚙️ Configuration

Every variable ships with a working default for development, so `./launch.sh` runs on a fresh clone with no env files.

- **Local dev:** create `client/.env`, `server/.env` or `cron/.env` (all gitignored).
- **Production (Railway):** variables are declared in `.railway/railway.ts`.

#### Client (`client/`)

| Variable                | Default                 | Description |
| ----------------------- | ----------------------- | ----------- |
| `VITE_API_URL`          | `http://localhost:3001` | API server URL, baked in at **build time**. A production build fails without it. |
| `VITE_GOOGLE_CLIENT_ID` | empty                   | Google sign in's web client id, baked in at build time. Empty hides sign in, and a production build fails without it. |
| `PORT`                  | none                    | Port for `npm start`, which serves the build. Set by Railway. |

#### Server (`server/`)

| Variable                      | Default                              | Description |
| ----------------------------- | ------------------------------------ | ----------- |
| `PORT`                        | `3001`                               | API listen port. Set by Railway in production. |
| `DATABASE_URL`                | `postgresql://localhost:5432/typurr` | Postgres connection. Required in production. |
| `ALLOWED_ORIGINS`             | `http://localhost:5173`              | Comma-separated origins for CORS and the origin check. `https://typurr.dev` in production, where it's required. |
| `GOOGLE_CLIENT_ID`            | empty                                | Checks Google ID tokens. Empty turns sign in off, and its route answers 404. Required in production. |
| `SESSION_DAYS`                | `180`                                | Days an idle session lasts. Each day's visit renews it. |
| `WRITE_RATE_LIMIT_PER_HOUR`   | `1000`                               | Each write bucket (test saves, boxes, settings, other account changes), per account or IP. |
| `SIGN_IN_RATE_LIMIT_PER_HOUR` | `100`                                | Sign in per IP. |
| `READ_RATE_LIMIT_PER_HOUR`    | `1000`                               | Reads per account or IP. |
| `NODE_ENV`                    | none                                 | `production` stops a start that's missing a required variable and sends the cookie as a `Secure` `__Host-session`. Set by Railpack. |

#### Cron (`cron/`)

| Variable       | Default                              | Description |
| -------------- | ------------------------------------ | ----------- |
| `DATABASE_URL` | `postgresql://localhost:5432/typurr` | Postgres connection. Required in production. |
| `NODE_ENV`     | none                                 | `production` stops a run that's missing `DATABASE_URL`. Set by Railpack. |

The schedule is set in `.railway/railway.ts` through `cronSchedule`: `0 9 * * *`, daily at 09:00 UTC.
