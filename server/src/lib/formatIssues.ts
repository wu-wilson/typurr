import type { ZodError } from 'zod';

const MAX_LISTED_ISSUES = 10;

const LOGGABLE_SEGMENT = /^(?:\d+|[a-z][A-Za-z]{0,31})$/;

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
