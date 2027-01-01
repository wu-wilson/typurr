---
paths:
  - "server/src/routes/auth.ts"
  - "server/src/services/google.ts"
  - "server/src/services/sessions.ts"
  - "server/src/middleware/session.ts"
---

# Sign In and Sessions

- Sign in runs in a window the app opens, so every failure has to land it on `signed-in.html#error`, a rate limit or an outage included. That's why `signInRouter` has its own error handler and mounts ahead of `loadSession`, whose errors answer in JSON.
- Success lands on `#ok=` with the account's `sub`, which tabs compare with their own. A fragment never reaches a server.
- A `state` that doesn't match leaves the `sign-in` cookie alone, since it may belong to a newer sign in.
- Log at most a status and an error code when Google refuses. The library's messages can quote the token or a whole page.
- The library already tries an unanswered request three times, so don't add a retry.
- Each sign in counts twice against its limit, which is by IP and leaves room for a classroom behind one address.
- The cookies are `Secure` and `__Host-` only in production, since Safari drops a `Secure` cookie on localhost.
- The database keeps only a token's SHA-256, so a copy of it can't sign anyone in.
