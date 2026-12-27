---
name: scribe
description: Audit documentation for accuracy and conciseness.
---

# Scribe

## When to use
After feature changes, env var changes, or doc edits. Before releases.

## What to check
- README env var tables match `server/src/config.ts`, `cron/src/config.ts`, `client/src/constants/config.ts`, `client/vite.config.ts`, the `.env.example` files and `.railway/railway.ts`, defaults included
- CLAUDE.md architecture section matches actual project structure
- The `.claude/rules` files describe the code's patterns as they are
- The skills match the code: the JSON contract in `data-model` against `server/src/routes`, `schemas`, `services` and `client/src/types`, the numbers in `economy`, the formulas in `typing-engine`, and the flows in `inspector`
- Any comment left in the code is one `.claude/rules/code-style.md` allows, and its reason is still true
- No removed features still documented in README or CLAUDE.md
- Every env var the code reads is in the README tables
- Architecture diagrams match actual service topology
- No em dashes, en dashes or semicolons in anything a player reads

## Output format
Markdown report. One section per finding: file path, what's wrong, suggested fix.
