import { fromAnotherAccount } from '../../hooks/useTestResult';

import type { TestResult } from '../../hooks/useTestResult';

export type RematchNews = { name: string | null } & ({ kind: 'sending' | 'sent' | 'unsaved' | 'unsent' } | { kind: 'theirsFirst'; id: string });

export function rematchNews(result: TestResult, sub: string | null): RematchNews | null {
  const { rematch, save } = result;
  if (!rematch || save.status === 'refused' || fromAnotherAccount(result, sub)) return null;
  const { name } = rematch;
  if (save.status === 'saving') return { kind: 'sending', name };
  if (save.status !== 'saved') return { kind: 'unsaved', name };
  const answer = save.challenge;
  if (answer?.status === 'waiting') return { kind: 'sent', name };
  return answer?.status === 'open' ? { kind: 'theirsFirst', name, id: answer.id } : { kind: 'unsent', name };
}
