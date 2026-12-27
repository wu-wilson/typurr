import { useEffect, useState } from 'react';

import { useReducedMotion } from './useMotion';

import { CAST_BY_ID } from '../constants/cats';

type RevealPhase = 'opening' | 'buildup' | 'out';

const RANK: Record<RevealPhase, number> = { opening: 0, buildup: 1, out: 2 };

const REVEAL_FRAME_MS = 110;

const WAITING_NUDGES = [-1, 1, -1, 1, 0, 0, 0, 0];

const FRAMES_PER_SHAKE = 2;

const WIGGLES = { common: 2, rare: 3, legendary: 2 };

const HARD_SHAKES = 3;
const REDUCED_HARD_SHAKES = 1;
const HARD_NUDGE = 2;

const BREATH_FRAMES = 4;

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
  const [furthest, setFurthest] = useState<RevealPhase>('opening');
  const nextFrame = tick + 1;
  if (cat !== null && knownAt === null) setKnownAt(nextFrame);
  const rarity = cat ? CAST_BY_ID.get(cat)?.rarity : undefined;
  const wiggleFrames = reduced ? 0 : WIGGLES[rarity ?? 'common'] * FRAMES_PER_SHAKE;
  const hardFrames = HARD_SHAKES * FRAMES_PER_SHAKE;
  const buildupFrames = rarity === 'legendary' ? hardFrames + (reduced ? 0 : BREATH_FRAMES) : 0;
  const since = knownAt === null ? -1 : tick - knownAt;
  let phase: RevealPhase = 'opening';
  if ((skipped && cat !== null) || since >= wiggleFrames + buildupFrames) phase = 'out';
  else if (since >= wiggleFrames) phase = 'buildup';
  if (RANK[furthest] > RANK[phase]) phase = furthest;
  const out = phase === 'out';

  useEffect(() => {
    setFurthest(phase);
  }, [phase]);

  useEffect(() => {
    if (out || stuck) return;
    const timer = window.setInterval(() => setTick((count) => count + 1), REVEAL_FRAME_MS);
    return () => window.clearInterval(timer);
  }, [out, stuck]);

  const side = tick % 2 === 0 ? -1 : 1;
  let nudge = 0;
  if (stuck || phase === 'out') nudge = 0;
  else if (phase === 'buildup') nudge = since - wiggleFrames < (reduced ? REDUCED_HARD_SHAKES : HARD_SHAKES) * FRAMES_PER_SHAKE ? HARD_NUDGE * side : 0;
  else if (since >= 0) nudge = side;
  else if (!reduced) nudge = WAITING_NUDGES[tick % WAITING_NUDGES.length];

  return { phase, nudge, skip: () => setSkipped(true) };
}
