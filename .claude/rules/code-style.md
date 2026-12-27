---
paths:
  - "**/*.{ts,tsx,css,html,sql,sh}"
---

# Code Style

## TypeScript

- Strict mode everywhere, and the client adds `noUnusedLocals`, `noUnusedParameters` and `noFallthroughCasesInSwitch`. No `any`: take `unknown` and narrow it. No `as` casts unless unavoidable, like custom properties in a `style` object. Prefer `interface` for object shapes and `type` for unions and intersections.
- The server parses every body, route param and query with Zod before using it, apart from Google's answer to sign in, whose code and state it checks by hand. The client trusts the API's JSON contract, so its casts to a response type live in `api<T>` alone.
- Components are `export const Name: React.FC<NameProps>` with `NameProps` right above. The generic `Segmented` and `Tabs` are arrows returning `React.ReactElement`, since `React.FC` takes no type parameter, and `ErrorBoundary` is the one class, since React only offers error boundaries as classes. A component memoized so a keystroke doesn't redraw it is a private `{Name}View` exported as `memo({Name}View)`.
- Hooks are `export function useName()`, and a Zustand store is `export const useName = create(...)`. A hook that returns several values types them as an interface above it, `Use{Name}Result` unless other files pass the shape around by a name of its own (`TypingTest`, `SettingsEditor`).
- Named exports only. The Vite and Railway configs are the only default exports, since their tools expect one.

## Comments

- Write no comments or docstrings, in any language, unless something outside the repo forces one, like a browser bug or a rule of Google's that the code can't show.
- Rename or rewrite code that's unclear without one, and put a decision worth keeping in the matching file in `.claude/rules` or `.claude/skills`.

## Imports

- Groups separated by blank lines. Client: third party, then components, then hooks and stores, then `lib`, then constants, then types through `import type`. Server and cron: third party (Node built-ins included), then the package's own modules (config, middleware, routes, schemas, services), then `lib`, then constants, then `import type`.
- Alphabetical by path within a group, with the file's own folder first.

## Naming

- Event handlers `handle{Event}` (`handleKeep`, `handleKeyDown`). Hooks `use{Name}`. Booleans read as plain words (`ready`, `loading`, `phone`, `away`), with `is` or `has` only where the bare word would be unclear (`hasCats`, `isPlausible`).
- PascalCase component files in one PascalCase folder per screen (`Shop/ShopOffer.tsx`), plus `common/`. camelCase for hooks, `lib`, helpers beside components and every server file (`useShopBox.ts`, `bests.ts`, `cafeLayout.ts`, `rateLimiter.ts`).
- SCREAMING_SNAKE_CASE constants (`BOX_COST`, `LOADING_DELAY_MS`) and PascalCase types. Zod schemas end in `Schema`, and a route's body schema is `{Name}BodySchema` in `schemas/{name}Body.ts`.
- Use the product's words: kibble, a box, the cafe, a cat that's out, the worn cat and its look, and a combination (mode, length, punctuation and numbers).

## Patterns

- Pure functions, early returns, no deep nesting. 2-space indent, semicolons always, single quotes in code and double quotes in JSX attributes.
- Server route handlers are async with no try/catch, since Express 5 passes a rejection to the tail error handler. A service catches only what it turns into an answer, like a cat the account hasn't met (`chooseCat`'s foreign key violation) or a time zone Postgres doesn't know.
- Client code catches every failed request. A store action answers with an outcome (`{ ok: false, reason }`) that its screen turns into a line, and a data hook turns a failure into one through `toUserMessage`.
- No dead code, unused imports or exports, or speculative abstractions.
- No `console.*` in client code. The server and the cron use `console.log` for lifecycle and outcomes, `console.warn` for refused input and Postgres out of reach at start, and `console.error` for failures, and never log a payload, token or header.
