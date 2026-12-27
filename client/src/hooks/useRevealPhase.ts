import { useEffect, useState } from 'react';

import { useReducedMotion } from './useMotion';

import { CAST_BY_ID } from '../constants/cats';

type RevealPhase = 'opening' | 'buildup' | 'out';

const RANK: Record<RevealPhase, number> = { opening: 0, buildup: 1, out: 2 };

const REVEAL_FRAME_MS = 110;

const WAITING = [-1, 1, -1, 1, 0, 0, 0, 0];

const HARD_FRAMES = 6;

const BUILDUP_FRAMES = HARD_FRAMES + 4;

const KNOWN_FROM_START = -Infinity;

interface UseRevealPhaseResult {
  phase: RevealPhase;
  nudge: number;
  skip: () => void;
}

export function useRevealPhase(cat: string | null, stuck: boolean): UseRevealPhaseResult {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);
  const [knownAt, setKnownAt] = useState<number | null>(cat === null ? null : KNOWN_FROM_START);
  const [skipped, setSkipped] = useState(false);
  const [reached, setReached] = useState<RevealPhase>('opening');
  if (cat !== null && knownAt === null) setKnownAt(tick + 1);
  const rarity = cat ? CAST_BY_ID.get(cat)?.rarity : undefined;
  const wiggleFrames = reduced ? 0 : rarity === 'rare' ? 6 : 4;
  const buildupFrames = rarity === 'legendary' ? (reduced ? HARD_FRAMES : BUILDUP_FRAMES) : 0;
  const since = knownAt === null ? -1 : tick - knownAt;
  let phase: RevealPhase = 'opening';
  if ((skipped && cat !== null) || since >= wiggleFrames + buildupFrames) phase = 'out';
  else if (since >= wiggleFrames) phase = 'buildup';
  if (RANK[reached] > RANK[phase]) phase = reached;
  const out = phase === 'out';

  useEffect(() => {
    setReached(phase);
  }, [phase]);

  useEffect(() => {
    if (out || stuck) return;
    const timer = window.setInterval(() => setTick((count) => count + 1), REVEAL_FRAME_MS);
    return () => window.clearInterval(timer);
  }, [out, stuck]);

  const side = tick % 2 === 0 ? -1 : 1;
  let nudge = 0;
  if (stuck || phase === 'out') nudge = 0;
  else if (phase === 'buildup') nudge = since - wiggleFrames < (reduced ? 2 : HARD_FRAMES) ? 2 * side : 0;
  else if (since >= 0) nudge = side;
  else if (!reduced) nudge = WAITING[tick % WAITING.length];

  return { phase, nudge, skip: () => setSkipped(true) };
}
