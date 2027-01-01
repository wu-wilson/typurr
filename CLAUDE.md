# CLAUDE.md: Typurr

## What This Is

Typurr is a typing test in the spirit of monkeytype, with cats to collect. Anyone can type and see a result. Everything else needs Google sign in: the first few tests each local day earn kibble, which buys boxes in the shop, each with a cat you haven't met, and the cat you wear tints the whole site in its colors. From a result, a signed in player can challenge a friend to the same words, and either one can then ask for a rematch. The routed screens are Type (`/`, with results in place after each test and the starter boxes until all three are open), Cafe (`/cafe`, where the cats you choose are out, and each met cat's page at `/cafe/:cat`), Shop, Stats, Settings, Account, Challenges (`/challenges`, whose turn it is, unused links and past results), About, a friend's challenge (`/c/:id`, a link with their words to type and both scores after) and not found. A phone with cats opens on the Cafe, and a guest sees a sign in page on every route but Type, About, a challenge and not found.

Look and feel come first: clean, calm, dense and professional, on a white page, with the cats as the pixel art.

## Architecture

- **client/**: React 19 + Vite 8 + TypeScript, Tailwind CSS v4, React Router 8 (`react-router`) and Zustand 5. `lib/signInWindow.ts` opens the window Google's sign in runs in, and charts are hand-drawn SVG. The dev server never leaves port 5173 (`strictPort`), which the API's allowlist names and sign in lands back on. Production is `serve -s dist` with `serve.json`, which caches the hashed `assets/` and `art/` for a year, sends `index.html`, `signed-in.html` and `fonts/` with `no-cache`, and turns clean URLs off so sign in's window loads `signed-in.html` itself rather than the app.
- **server/**: Express 5 + TypeScript. `pg` with its built-in pool, Zod 4, `google-auth-library` for Google sign in's code exchange and ID token, `express-rate-limit`, `compression`, `cors` and `cookie`. Route files under `/api` over services. It serves JSON only, apart from sign in's redirects.
- **cron/**: TypeScript Node script that deletes expired sessions and exits.
- **schema.sql**: the Postgres 18 schema and the 50 seeded cats, which `launch.sh` applies on every start when the database is reachable.
- **.railway/railway.ts**: the whole Railway project (Postgres, the client at `typurr.dev`, the server at `api.typurr.dev` and the cron), with a `package.json` for the SDK alone.

## Commands

- `railway redeploy --service <name> --from-source --yes` deploys `master` to production, where the name is `server`, `client` or `cron`. Deploys are manual, so only run this when asked.

## Key Decisions

- **Only signed in players are kept.** A guest's test gets its result from the client's math, with the server's formulas, and nothing is sent or kept but a finished challenge, which saves to the account they sign in to from its result. Unlock your first cat asks a guest to sign in, then opens the boxes the account has left.
- **Practice is never saved.** A test of the letters Stats lists stays in the browser, so it earns nothing and changes no best, stat or key map.
- **The server is the only copy.** A failed save offers Try again, on the result or, once that has gone, in the page's message.
- **The browser keeps almost nothing.** Reduce motion and Sound belong to the device and live in `localStorage`. The account lives in memory.
- **Unmet cats stay a surprise.** A box only ever shows the same gray cat peeking over its rim, the cafe's grid shows an unmet cat's name under its silhouette, `/cafe/:cat` sends the id of a cat the account hasn't met to the cafe, and the cat appears in color at the reveal. Only a challenge shows one sooner, since it's the other player's cat.
- **`/about` can't move.** Google's sign in links to it as the privacy policy.
- **Only the open pages are crawled.** `sitemap.xml` lists `/` and `/about`, and `robots.txt` keeps crawlers off every page that asks a guest to sign in. A search engine can still list the bare address of one it finds a link to.
- **A challenge has a preview but isn't in search.** People share its link in chats, so `robots.txt` leaves `/c/` open, and `App` adds a `noindex` tag there, which a search engine sees once the page has run.

## Do NOT

- Write test files or install testing libraries, ESLint or Prettier. TypeScript `strict` is the only check.
- Write comments or docstrings in any file, unless something outside the repo forces one, like a browser bug or a rule of Google's that the code can't show. Rename or rewrite code that's unclear without one, and put a decision worth keeping in the matching file in `.claude/rules` or `.claude/skills`.
- Use UI component, animation or charting libraries. Build from scratch with Tailwind and CSS.
- Add a pixel font, a font picker or a font from a CDN.
- Draw pixel art at a fractional scale, smooth it, or edit a file in `client/public/art` by hand.
- Put an em dash, an en dash or a semicolon in anything a player reads, or marketing words like elevate, seamless or effortless.
- Show blank screens. Every state (loading, empty, a failed load, a guest's sign in page, a screen that broke, not found, a server out of reach) has designed UI.

## Rules (each loads when a file its `paths` match is read or edited)

A new file matches no narrow path, so first read the rules for what it does.

- `.claude/rules/code-style.md`: TypeScript, imports, naming, error handling and what earns a place in these docs.
- `.claude/rules/component-patterns.md`: the account, state, loading data, screens, menus, presses, sound and messages, for any client file.
- `.claude/rules/account-store.md`: requests, other tabs, sign in and deleting an account, on the client.
- `.claude/rules/challenges.md`: a challenge's state, loading, names, links and news, on the client.
- `.claude/rules/focus-and-scroll.md`: how scroll and focus move after Back, a route change or a layout switch.
- `.claude/rules/styling.md`: the look, which shared component to use, type, states, forced colors and motion.
- `.claude/rules/responsive.md`: breakpoints, the column, touch and the viewport.
- `.claude/rules/server-patterns.md`: routes, validation, security, errors, logging and config, for the server and the cron.
- `.claude/rules/database.md`: queries, locks, retries, `schema.sql` and time zones.
- `.claude/rules/sign-in.md`: Google sign in, sessions and their cookies.
- `.claude/rules/challenge-input.md`: the words, speeds and names other players see.
