---
paths:
  - "{client,server,cron}/**/*.{ts,tsx}"
---

# Code Style

## TypeScript

- Strict mode everywhere, with `noUnusedLocals`, `noUnusedParameters` and `noFallthroughCasesInSwitch`, plus `noImplicitReturns` in the client. No `any`: take `unknown` and narrow it. No `as` casts unless unavoidable, like custom properties in a `style` object. Prefer `interface` for object shapes and `type` for unions and intersections.
- The client trusts the API's JSON contract, so its casts to a response type live in `api<T>` alone.
- Components are `export const Name: React.FC<NameProps>` with `NameProps` right above. The generic `Segmented` and `Tabs` are arrows returning `React.ReactElement`, since `React.FC` takes no type parameter, and `ErrorBoundary` is the one class, since React only offers error boundaries as classes. A component memoized so a keystroke doesn't redraw it is a private `{Name}View` exported as `memo({Name}View)`.
- `client/src/react-types.ts` takes `undefined` out of what a `React.FC` can return, so one that forgets its final `return` fails `tsc` instead of rendering nothing. It isn't a `.d.ts` because `skipLibCheck` would hide its own errors there.
- Hooks are `export function useName()`, and a Zustand store is `export const useName = create(...)`. A hook that returns several values types them as an interface above it, `Use{Name}Result` unless other files pass the shape around by a name of its own (`TypingTest`, `SettingsEditor`).
- Named exports only. The Vite and Railway configs are the only default exports, since their tools expect one.

## Imports

- Groups separated by blank lines. Client: third party, then components, then hooks and stores, then `lib`, then constants, then types through `import type`. Server and cron: third party (Node built-ins included), then the package's own modules (config, middleware, routes, schemas, services), then `lib`, then constants, then `import type`.
- Alphabetical by path within a group, with the file's own folder first.

## Naming

- Event handlers `handle{Event}` (`handleKeep`, `handleKeyDown`). Hooks `use{Name}`. Booleans read as plain words (`ready`, `loading`, `phone`, `away`), with `is` or `has` only where the bare word would be unclear (`hasCats`, `isPlausible`).
- PascalCase component files in one PascalCase folder per screen (`Shop/ShopOffer.tsx`), plus `common/`. camelCase for hooks, `lib`, helpers beside components and every server file (`useShopBox.ts`, `bests.ts`, `cafeLayout.ts`, `rateLimiter.ts`).
- SCREAMING_SNAKE_CASE constants (`BOX_COST`, `LOADING_DELAY_MS`) and PascalCase types. Zod schemas end in `Schema`.
- Use the product's words: kibble, a box, the cafe, a cat that's out, the worn cat and its look, and a combination (mode, length, punctuation and numbers).

## Patterns

- Pure functions, early returns, no deep nesting. 2-space indent, semicolons always, single quotes in code and double quotes in JSX attributes.
- A service catches only what it turns into an answer, like a cat the account hasn't met (`chooseCat`'s foreign key violation) or a time zone whose name the table refuses (`updateTimeZone`'s check violation).
- Client code catches every failed request. A store action answers with an outcome (`{ ok: false, reason }`) that its screen turns into a line, and a data hook turns a failure into one through `toUserMessage`.
- No dead code, unused imports or exports, or speculative abstractions.
- Docs change with the code they describe, like the `data-model` skill with an endpoint and `core-flows` with a screen. An env var and its default go in its package's `config.ts` and `.env.example` and in README's table, and in `.railway/railway.ts` if production sets it.
- No `console.*` in client code. The server and the cron use `console.log` for lifecycle and outcomes, `console.warn` for refused input and Postgres out of reach at start, and `console.error` for failures.
