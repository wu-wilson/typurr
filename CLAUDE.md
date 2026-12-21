# CLAUDE.md: Typurr

## What This Is

Typurr is a typing test in the spirit of monkeytype, with cats to collect. Anyone can type and see a result. Everything else needs Google sign in: the first five tests each local day earn 20 kibble, a box in the shop costs 100 and holds a cat you haven't met, and the cat you wear tints the whole site in its colors. The routed screens are Type (`/`, with results in place after each test and the starter boxes until all three are open), Cafe (`/cafe`, where up to eight cats are out, and each met cat's page at `/cafe/:cat`), Shop, Stats, Settings, Account, About and not found. A phone with cats opens on the Cafe, and a guest sees a sign in page on every route but Type, About and not found.

The design system lives in this repo: `.claude/rules/styling.md` holds the visual rules and the shared components, `.claude/rules/responsive.md` the layout, the `design-tokens` skill every token and the look's rule, and the `pixel-art` skill the art and how cats move. Look and feel come first: clean, calm and dense, on a white page, with the cats as the only pixel art.

## Architecture

- **client/**: React 19 + Vite 8 + TypeScript (strict). Tailwind CSS v3. Zustand 5 for shared state: `usePlayer` (`store/player.ts`) holds the signed in account in memory and makes every call that changes it, `useUi` holds what the shell has open (the account menu and sign in), a look previewed for a moment and the changes a control shows its own line for, and `useTestOptions` (`store/test.ts`) the test picked on the words card, and a few hooks keep a store of their own beside them, like `useCafeView`, `useOnboarding` and `useGiftReveal`. React Router 7 (`react-router`). `lib/api.ts` sends each request with the session cookie and a timeout, and `lib/signInWindow.ts` opens the window Google's sign in runs in. Lexend and Chivo Mono (and Google Sans Flex for Continue with Google) are self-hosted from `public/fonts`, the art is served from `public/art`, and charts are hand-drawn SVG. Production is `serve -s dist` with `serve.json`, which caches the hashed `assets/` and `art/` for a year, sends `index.html`, `signed-in.html` and `fonts/` with `no-cache`, and turns clean URLs off so sign in's window loads `signed-in.html` itself rather than the app.
- **server/**: Express 5 + TypeScript (strict). `pg` with its built-in pool, Zod 4 on every body, route param and query (Google's answer to sign in aside), `google-auth-library` for Google sign in's code exchange and ID token, `express-rate-limit`, `cors` and `cookie`. Route files under `/api` (`auth`, `me`, `tests`, `stats`, `cats`, `shop`, `boxes`, `gifts`, `account`) over services that hold the SQL and the rules. It serves JSON only, apart from sign in's redirects.
- **cron/**: TypeScript Node script that deletes expired sessions and exits. Railway runs it daily at 09:00 UTC.
- **schema.sql**: the Postgres 18 schema and the 50 seeded cats, idempotent, which `launch.sh` applies on every start when the database is reachable.
- **.railway/railway.ts**: the whole Railway project (Postgres, the client at `typurr.dev`, the server at `api.typurr.dev` and the cron), with a `package.json` for the SDK alone.

## Key Decisions

- **Only signed in players are kept.** A guest's test gets its result from the client's math, with the server's formulas, and nothing is sent or kept. Kibble, cats, boxes, looks, the cafe, the shop, stats and bests, settings and the account need a Google account, and their screens show a guest the gray room, one line and Continue with Google (`SignInPage`). Unlock your first cat asks a guest to sign in, then opens the boxes the account has left.
- **The server is the only copy.** `GET /api/me` fills `usePlayer` on load, and a load that fails, a 401 or no answer alike, leaves a guest. The store sends test saves, boxes, gift claims, changes, a delete, the download and reads of `/api/me` through one queue, one at a time in the order they were made. A test goes to `POST /api/tests` the moment it ends and saves on the server's clock, and a failed save offers Try again with the same `clientId`, which saves once. Wearing a cat, the profile cat, who's out and a setting show at once over the account the server last confirmed, and go back with the `changeFailed` line if the server refuses one or can't be reached, unless a later change to the same thing is still on its way. A 401 on any call drops the account and shows the `sessionEnded` line.
- **The browser keeps almost nothing.** Reduce motion belongs to the device and lives in `localStorage`. A `BroadcastChannel` tells the other tabs about a sign in, a sign out or a delete, which take turns across tabs under a Web Lock over the shared cookie. A claimed gift goes to them too, and they read the account again. So does a tab that comes back once the account has gone 10 minutes unread, or a page that Back restores from the browser's cache.
- **The economy runs on the server.** Its numbers live in `server/src/constants.ts`, and `client/src/constants/economy.ts` mirrors the few the client shows. The server recomputes wpm, raw and accuracy from the counts and refuses implausible tests. The balance is counted, never stored: 20 for each test with an earning slot, plus the gifts claimed, less 100 for each cat with no starter slot.
- **Gifts are given by hand.** There's no admin screen: the owner inserts a row in `kibble_gifts`, an amount and an optional message, for one account, or with no account for every account made by then (`users.created_at`). From the first cat on, a line in the page's notices says gifts are waiting, and Open plays the oldest gift's card at once, a modal like a box's reveal, while its claim goes out (`POST /api/gifts/:id/claim`). Its kibble goes to the header only once the claim is in.
- **A day is the account's local day.** A test earns on its finish time's day in the account's time zone, which sign in and every test update. Legacy zone names map to current ones, and a zone the server can't use is ignored.
- **Sessions are cookies.** `__Host-session` in production, `HttpOnly`, `Secure` and `SameSite=Lax`, holding 32 random bytes whose SHA-256 is all the database keeps. A session slides once a day and ends after `SESSION_DAYS` (180) idle days. Signing in always issues a new token and ends the one the request carried.
- **The worn cat is the theme, on a white page.** Each cat's look is ten tokens in `constants/themes.ts`, four tuned by eye and the rest derived from the cat's six seed colors by one rule, which `useTheme` sets on `:root`: the header's tint, selection, the caret, the chart's line, the nav underline and accent text. The page, the cards and the one ink primary button stay the same in every look, and a dark cat darkens only the header. `useUi().previewCat` wears a look for a moment (a starter box opening, the starter pick, the shop's reveal, a cat page's look under the pointer), and a new look repaints the page in a pixel wipe out from its cat (`useLookWipe`). Before the first cat, and for a guest, the look is warm gray (`GUEST_LOOK`).
- **Every cat moves on its own sheet.** All 50 have a full sheet with the same rows and timing, so any worn cat dozes, hops, cheers and stretches. In the cafe a cat ticked out walks in, one sent home poofs out and the last cat takes its seat and walks over, and every so often one cat on the floor gets up to stretch or stroll. Reduce motion holds every cat still.
- **The cats are the pixel art.** The cats, the mystery box with its peeking cat and the logo (the cast's head over a keyboard) are pixel art at whole scales. The furniture, the icons and the kibble glyph are flat. The Cafe's room draws at 2x below a 1280px window and on phones, 3x to 1920px and 4x past it (`useRoomScale`), and a cat outside the room, on a card's top edge (`CatPerch`) or a hairline (`CatStand`), draws at `usePerchScale`, 3x from desktop up and 2x on a phone. The reveals' cats and a cat page's stage draw at 4x, tiles at 2x, and the shop's card keeps 3x on a phone, 2x under 360px.
- **One column, one header.** Every page aligns to a centered column, `--col`: 1200px at most, with 24px gutters (20 on a phone), and from desktop up the sticky header's contents sit in it too, with its tint and hairline running edge to edge. Signed in, its right end is kibble (from the first cat on) and the profile cat, which opens the account menu (Account, Settings, Sign out), and a guest's Sign in opens it with Continue with Google. A phone has a slim top bar and four tabs at the bottom, and the menu opens as a sheet.
- **Messages in place.** The store raises notices as data (`types/notice.ts`) and `components/Notices/copy.ts` writes their words. Each says what happened, what's safe and at most one next step, with no icon. The reveals are the only modals, a box's cat and a gift, and a phone's pickers and the account menu open as sheets.
- **Unmet cats stay a surprise.** A box only ever shows a mystery silhouette, the cafe's grid shows an unmet cat's name under its silhouette, `GET /api/cats/:id` answers 404 for a cat the account hasn't met, `/cafe/:cat` sends such an id to the cafe, and the cat appears in color at the reveal, which keeps it off the account on screen until it's out.
- **Only the open pages are indexed.** `sitemap.xml` lists `/` and `/about`, since every other page asks a guest to sign in, and `robots.txt` keeps settings and account out of search.

## Do NOT

- Write test files or install testing libraries, ESLint or Prettier. TypeScript `strict` is the only check.
- Use `any`, `as` casts (unless unavoidable), or default exports (the Vite, Tailwind, PostCSS and Railway configs aside).
- Use UI component, animation or charting libraries. Build from scratch with Tailwind and CSS.
- Keep a player's data in the browser. The account lives in memory, and only Reduce motion goes in `localStorage`.
- Hardcode hex colors in components. Use the Tailwind tokens mapped from the custom properties in `index.css`.
- Round a corner past 8px, or use pills, gradients, glows, blur, dot separators or colored status dots. Shadows are the tokens in `tailwind.config.js`: `shadow-card`, `shadow-pop` and `shadow-modal`, a Settings segment's `shadow-raised`, and the 1px outlines and accent rings, drawn as box shadows. Google's sign in button keeps Google's own look.
- Put more than one filled button on a screen, or a tap target under 44px on a phone. The filled one is ink, never the cat's color.
- Add a pixel font, a font picker or a font from a CDN.
- Draw pixel art at a fractional scale, smooth it, or edit a file in `client/public/art` by hand.
- Put an em dash, an en dash or a semicolon in anything a player reads, or marketing words like elevate, seamless or effortless.
- Put a message in a popup or a toast, or open a modal other than the two reveals. Messages appear in place.
- Show blank screens. Every state (loading, empty, a failed load, a guest's sign in page, a screen that broke, not found) has designed UI, and a loading line waits `LOADING_DELAY_MS` (1000ms) so a fast load never flashes it.
- Allow horizontal overflow, or use `h-screen` / `min-h-screen`. Use `min-h-dvh`.
- Use `console.*` in client code.
- Trust the browser's numbers. The server computes results, checks plausibility and counts the balance from rows.
- String-concatenate input into SQL. Use parameterized queries (`$1`, `$2`).
- Log payloads, tokens or headers, or let a raw pg or Google error reach the client.

## Rules (path scoped, loaded when editing matching files)

- `.claude/rules/code-style.md`: TypeScript, docstrings, imports, naming and error handling. Loads for `client/src/**/*.{ts,tsx}`, `server/**/*.ts` and `cron/**/*.ts`.
- `.claude/rules/component-patterns.md`: file structure, state and the account store, data loading, focus and Esc, and messages. Loads for `client/src/**/*.{ts,tsx}`.
- `.claude/rules/styling.md`: the visual language, tokens and the look, the shared components and their sizes, corners and shadows, type, interactive states and motion. Loads for `client/src/**/*.{tsx,css}` and `client/tailwind.config.js`.
- `.claude/rules/responsive.md`: breakpoints, the column, the header and a phone's bars, the room's scale, tap targets and safe areas. Loads for `client/src/**/*.{tsx,css}`.
- `.claude/rules/server-patterns.md`: routes, validation, the database, security and the cron. Loads for `server/src/**/*.ts` and `cron/src/**/*.ts`.

## Skills

- `.claude/skills/design-tokens/`: the fixed tokens, the look's ten and how each cat's are derived, the type scale, corners, shadows, layers, the column and the room's scale.
- `.claude/skills/data-model/`: the seven tables, the balance rule, and the JSON contract for every endpoint.
- `.claude/skills/economy/`: earning, gifts, the balance, the starter boxes, and the shop's odds and roll.
- `.claude/skills/typing-engine/`: modes, words, counting, the formulas, plausibility, and keys and focus.
- `.claude/skills/pixel-art/`: the art the app ships, the sprite and loop sheets, how cats animate, and whole scales.
