import { useEffect, useState } from 'react';

import { useReducedMotion } from './useMotion';

import { CAST_BY_ID } from '../constants/cats';

/** Where a reveal stands: the box wiggling, a legendary's build up, or the cat out. */
type RevealPhase = 'opening' | 'buildup' | 'out';

/** Each phase's place in a reveal, which only ever moves forward. */
const RANK: Record<RevealPhase, number> = { opening: 0, buildup: 1, out: 2 };

/** One frame of the box's motion (ms). Two frames make a wiggle. */
const REVEAL_FRAME_MS = 110;

/** The wiggle while the box waits on its cat: twice, then a breath. */
const WAITING = [-1, 1, -1, 1, 0, 0, 0, 0];

/** How long a legendary's three hard shakes take (frames), two art pixels each way. */
const HARD_FRAMES = 6;

/** The build up's frames after the last wiggle: three hard shakes, then a breath. */
const BUILDUP_FRAMES = HARD_FRAMES + 4;

/** Result of {@link useRevealPhase}. */
interface UseRevealPhaseResult {
  phase: RevealPhase;
  /** The box's sideways nudge this frame, in art pixels. */
  nudge: number;
  /** Skips to the cat, at once if it's known and as soon as it is otherwise. */
  skip: () => void;
}

/**
 * Times a box opening in whole frames: it wiggles while the cat is on its way, then a little longer the rarer the cat.
 * @param cat - The cat inside, or null while the box is still opening
 * @param stuck - Holds the box still, as when the connection dropped
 * @returns The phase, the box's nudge, and a skip
 */
export function useRevealPhase(cat: string | null, stuck: boolean): UseRevealPhaseResult {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);
  // A reveal that mounts with its cat already known, as when Back moves it to another screen that shows it, picks up
  // with the cat out rather than putting it back in its box.
  const [knownAt, setKnownAt] = useState<number | null>(cat === null ? null : -Infinity);
  const [skipped, setSkipped] = useState(false);
  // The furthest phase shown, so Reduce motion turning off, which adds back the frames it skipped, never puts the cat
  // back in its box.
  const [reached, setReached] = useState<RevealPhase>('opening');
  // The count starts from the frame after the cat arrives, so the box finishes the nudge it's on and none is cut short.
  if (cat !== null && knownAt === null) setKnownAt(tick + 1);
  const rarity = cat ? CAST_BY_ID.get(cat)?.rarity : undefined;
  // Twice more for a common and three times for a rare, then a legendary's build up of three hard shakes. Reduced motion
  // skips the wiggles, and a legendary still shakes once.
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

  // Every shake keeps to the same clock, hard ones too, so each swings across from the one before.
  const side = tick % 2 === 0 ? -1 : 1;
  let nudge = 0;
  if (stuck || phase === 'out') nudge = 0;
  else if (phase === 'buildup') nudge = since - wiggleFrames < (reduced ? 2 : HARD_FRAMES) ? 2 * side : 0;
  else if (since >= 0) nudge = side;
  else if (!reduced) nudge = WAITING[tick % WAITING.length];

  return { phase, nudge, skip: () => setSkipped(true) };
}
