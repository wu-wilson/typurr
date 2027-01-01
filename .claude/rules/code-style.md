---
paths:
  - "{client,server,cron}/**/*.{ts,tsx}"
---

# Code Style

## TypeScript

- No `any`: take `unknown` and narrow it. Cast with `as` only where nothing else works, like custom properties in a `style` object.
- The client trusts the API's JSON contract, so `api<T>` holds its only casts to a response type.
- `interface` for object shapes, `type` for unions and intersections.
- Components are `export const Name: React.FC<NameProps>`. A generic one (`Segmented`, `Tabs`) returns `React.ReactElement` instead, since `React.FC` takes no type parameter.
- One memoized so a keystroke doesn't redraw it is a private `{Name}View`, exported as `memo({Name}View)`.
- `react-types.ts` makes a component that forgets its final `return` fail `tsc`. It isn't a `.d.ts`, where `skipLibCheck` would hide its own errors.
- Hooks are `export function useName()`, and a Zustand store is `export const useName = create(...)`. Type a hook's several values as `Use{Name}Result`, or by a name of its own if other files pass it around (`TypingTest`).
- Named exports only, except in a config whose tool expects a default.

## Imports

Split groups with a blank line, and sort each by path with the file's own folder first. Types come last, through `import type`.

- **Client**: third party, components, hooks and stores, `lib`, constants.
- **Server and cron**: third party and Node, the package's own modules, `lib`, constants.

## Naming

- Event handlers are `handle{Event}`. Booleans are plain words (`ready`, `phone`), with `is` or `has` only where the bare word would be unclear (`hasCats`).
- Components are PascalCase files in one folder per screen (`Shop/ShopOffer.tsx`), plus `common/`. Hooks, `lib`, helpers beside components and every server file are camelCase.
- Constants are `SCREAMING_SNAKE_CASE`, and Zod schemas end in `Schema`.
- Use the product's words: kibble, a box, the cafe, a cat that's out, the worn cat and its look, and a combination (mode, length, punctuation and numbers).

## Patterns

- Pure functions, early returns, no deep nesting. 2-space indent, semicolons, single quotes in code and double quotes in JSX attributes.
- A service catches only what it turns into an answer, like the foreign key violation for a cat the account hasn't met.
- The client catches every failed request. A store action returns `{ ok: false, reason }` for its screen to put into words, and a data hook uses `toUserMessage`.
- No dead code, unused exports or speculative abstractions.
- No `console.*` in the client. The server and cron use `console.log` for lifecycle and outcomes, `console.warn` for refused input or Postgres out of reach at start, and `console.error` for failures.

## Docs

- Docs change with the code they describe, like `data-model` with an endpoint and `core-flows` with a screen.
- A line earns its place in `.claude` only if someone changing the code would get it wrong without it and couldn't see it in the code. Fold a change into the line it belongs to instead of adding one.
- A new env var goes in its package's `config.ts` and `.env.example`, README's table, and `.railway/railway.ts` if production sets it.
