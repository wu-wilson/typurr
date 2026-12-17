---
name: scribe
description: Audit documentation and docstrings for accuracy and conciseness.
---

# Scribe

## When to use
After feature changes, env var changes, or doc edits. Before releases.

## What to check
- README env var tables match `server/src/config.ts`, `cron-cleanup/src/config.ts`, `client/src/constants/config.ts`, `client/vite.config.ts`, the `.env.example` files and `.railway/railway.ts`, defaults included
- CLAUDE.md architecture section matches actual project structure
- The `.claude/rules` files describe the code's patterns as they are
- The skills match the code: the JSON contract in `data-model` against `server/src/routes`, `schemas`, `services` and `client/src/types`, the numbers in `economy`, the formulas in `typing-engine`, and the flows in `inspector`
- Every export (functions, hooks, components, types, constants and Zod schemas) has a current JSDoc
- Every docstring follows the rule in `.claude/rules/code-style.md`: an overview of strictly one line, then a concise `@param` for every param and `@returns` for the return value, never squeezed into one line. No `@returns` for `void`, an async function's says when it settles and how it rejects when callers handle that, a component always has one and documents its props as one `@param props` line, and a wrapped tag description continues three spaces in after the `*`. Internal helpers with a docstring follow it too, and a memoized component's private `View` and its export each carry their own
- `@param`/`@returns` descriptions are prose only. Don't restate the type. Add semantic info the signature doesn't carry (units, ranges, null behavior, format, side effects)
- Params in docstrings match the actual function signature (names + count)
- Return descriptions haven't drifted from current behavior
- No `@throws` tags. Error semantics belong in the prose overview or a returned result shape
- Interface fields use inline `/** one-line */` above each field that needs explaining
- No removed features still documented in README or CLAUDE.md
- Every env var the code reads is in the README tables
- Architecture diagrams match actual service topology
- No em dashes, en dashes or semicolons in anything a player reads

## Output format
Markdown report. One section per finding: file path, what's wrong, suggested fix.
