import type { ZodError } from 'zod';

/** Most issues listed in one log line, since a malformed array can raise one per element. */
const MAX_LISTED_ISSUES = 10;

/** A field name or an index. Any other segment is a key the request chose, such as a symbol in `keyCounts`, and is masked. */
const LOGGABLE_SEGMENT = /^(?:\d+|[a-z][A-Za-z]{0,31})$/;

/**
 * Summarize Zod issues as `path: code` pairs for the logs, with no received values, so no payload lands there.
 * @param issues - Issues from a failed `safeParse`
 * @returns The first 10 as a comma-separated list, like `test.durationMs: too_big`, with a path segment not shaped like
 *   a field name or an index masked (`test.keyCounts.*: invalid_key`), plus a count of the rest
 */
export function formatIssues(issues: ZodError['issues']): string {
  const listed = issues
    .slice(0, MAX_LISTED_ISSUES)
    .map((issue) => {
      const path = issue.path.map((segment) => (LOGGABLE_SEGMENT.test(String(segment)) ? String(segment) : '*'));
      return `${path.join('.') || '(root)'}: ${issue.code}`;
    })
    .join(', ');
  return issues.length > MAX_LISTED_ISSUES ? `${listed} (+${issues.length - MAX_LISTED_ISSUES} more)` : listed;
}
