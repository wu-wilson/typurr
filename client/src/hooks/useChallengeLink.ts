import { useEffect, useState } from 'react';

import { challengeLink } from '../components/common/places';
import { wholeSpeeds } from '../components/Test/speed';

import { usePlayer } from '../store/player';

import type { TestResult } from './useTestResult';

interface UseChallengeLinkResult {
  link: string | null;
  failed: boolean;
  retry: () => void;
}

export function useChallengeLink({ input, words, points, save }: TestResult): UseChallengeLinkResult {
  const makeLink = usePlayer((state) => state.makeLink);
  const [link, setLink] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const saved = save.status === 'saved';

  useEffect(() => {
    if (!saved) return;
    let cancelled = false;
    setFailed(false);
    void makeLink({ clientId: input.clientId, words, speeds: wholeSpeeds(points) }).then((outcome) => {
      if (cancelled) return;
      if (outcome.ok) setLink(challengeLink(outcome.id));
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [saved, input, words, points, attempt, makeLink]);

  return { link, failed, retry: () => setAttempt((count) => count + 1) };
}
