## ⚡ Overview

[**Typurr**](https://typurr.dev) is a typing test where you collect cats. Anyone can type and see a result. Sign in with Google and your first five tests each day earn kibble, kibble opens boxes in the shop, and each box holds a cat you haven't unlocked. The cat you wear tints the whole site in its colors, and your account lives on the server, so it follows you to any device.

## 🔭 Architecture

```
┌──────────────────────────────────────────────┐
│                   Browser                    │
│                                              │
│   ┌───────────┐   ┌─────────┐                │
│   │ React UI  │←→ │ Zustand │ ← the account  │
│   │(Tailwind) │   │  Store  │   in memory    │
│   └───────────┘   └────┬────┘                │
└────────────────────────┼─────────────────────┘
                         │ HTTPS + session cookie
┌────────────────────────┴──────────┐    ┌────────────────┐
│  Express API                      │←──→│     Google     │
│  /api/auth  /api/me  /api/tests   │    │  (ID tokens)   │
│  /api/boxes  /api/shop  /api/stats│    └────────────────┘
│  /api/cats/:id  /api/account      │
└────────────────────────┬──────────┘
                         │
      ┌──────────────────┴───────────────────┐    ┌────────────────┐
      │               Postgres               │←───│  Cron Cleanup  │
      │  (cats, users, sessions,             │    │    (daily)     │
      │   user_cats, tests)                  │    │expired sessions│
      └──────────────────────────────────────┘    └────────────────┘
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

#### Cron Cleanup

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

With no env files a guest's test works, and everything else needs an account. To sign in locally, put a web client id in `client/.env` as `VITE_GOOGLE_CLIENT_ID` and in `server/.env` as `GOOGLE_CLIENT_ID`, both or neither. The client must allow `http://localhost` and `http://localhost:5173` as JavaScript origins.

The cron isn't started by `launch.sh`. It's a scheduled job on Railway. To run it once locally: `cd cron-cleanup && npm install && npm run build && npm start`.

## ☁️ Deployment

Deployed on [Railway](https://railway.app) as three services and a database, all declared in `.railway/railway.ts`. The client is a Vite build served by `serve` (`typurr.dev`), the server runs as a separate API (`api.typurr.dev`), and the cleanup runs daily to delete expired sessions. DNS via [Cloudflare](https://www.cloudflare.com).

1. Run `npm install` in `.railway/`, then `railway init` at the repo root, `railway config plan` and `railway config apply`.
2. Apply `schema.sql` in the Postgres service's Database tab, and again after each change to it. It's idempotent.
3. Point the DNS records at Railway. The apex and `api` are DNS only, so Railway serves both and the server trusts exactly one proxy hop. `www` is proxied with a redirect rule to the apex.

## ⚙️ Configuration

Every variable the server and client read in development ships with a working default, so `./launch.sh` runs on a fresh clone with no env files. Override only to change a default.

- **Local dev:** create `client/.env`, `server/.env` or `cron-cleanup/.env` (all gitignored).
- **Production (Railway):** variables are declared in `.railway/railway.ts`.

#### Client (`client/`)

| Variable                | Default                 | Description |
| ----------------------- | ----------------------- | ----------- |
| `VITE_API_URL`          | `http://localhost:3001` | API server URL, baked in at **build time**. A production build fails without it. |
| `VITE_GOOGLE_CLIENT_ID` | empty                   | Google sign in's web client id, baked in at build time. Empty hides sign in, and a production build fails without it. |
| `PORT`                  | none                    | Port `serve` binds the built client to in `npm start`. Set by Railway, unused by `npm run dev`. |

#### Server (`server/`)

| Variable                      | Default                              | Description |
| ----------------------------- | ------------------------------------ | ----------- |
| `PORT`                        | `3001`                               | API listen port. Set by Railway in production. |
| `DATABASE_URL`                | `postgresql://localhost:5432/typurr` | Postgres connection. Required in production. |
| `ALLOWED_ORIGINS`             | `http://localhost:5173`              | Comma-separated origins for CORS and the origin check. `https://typurr.dev` in production, where it's required. |
| `GOOGLE_CLIENT_ID`            | empty                                | Checks Google ID tokens. Empty turns sign in off, and its route answers 404. Required in production. |
| `SESSION_DAYS`                | `180`                                | How long an idle session lasts. Each day a player visits, it slides out again. |
| `WRITE_RATE_LIMIT_PER_HOUR`   | `1000`                               | Each write bucket (test saves, boxes, settings, other account changes), per account or IP. |
| `SIGN_IN_RATE_LIMIT_PER_HOUR` | `100`                                | Sign in per IP. |
| `READ_RATE_LIMIT_PER_HOUR`    | `1000`                               | Reads per account or IP. |
| `NODE_ENV`                    | none                                 | `production` stops a start that's missing a required variable and sends the cookie as a `Secure` `__Host-session`. Set by Railpack. |

#### Cron Cleanup (`cron-cleanup/`)

| Variable       | Default                              | Description |
| -------------- | ------------------------------------ | ----------- |
| `DATABASE_URL` | `postgresql://localhost:5432/typurr` | Postgres connection. Required in production. |
| `NODE_ENV`     | none                                 | `production` stops a run that's missing `DATABASE_URL`. Set by Railpack. |

The schedule is set in `.railway/railway.ts` through `cronSchedule`: `0 9 * * *`, daily at 09:00 UTC.
