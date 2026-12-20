import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';

import { RevealCard } from './RevealCard';
import { RevealShell } from './RevealShell';
import { warmSheet } from '../common/catMoves';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { LiveRegion } from '../common/LiveRegion';
import { MysteryBox } from '../common/MysteryBox';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { middleOf } from '../../hooks/useLookWipe';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useRevealPhase } from '../../hooks/useRevealPhase';
import { holdBoxCats, showBoxCat } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';

import type { WipeOrigin } from '../../hooks/useLookWipe';

/** The cat's and the box's scale on the card, at every width. */
const SCALE = 4;

/** After this long (ms) a reveal still waiting on the server says it's taking its time. */
export const SLOW_MS = 2000;

/** What a reveal still waiting on the server says. */
export const SLOW_LINE = "Still opening (this one's taking its time).";

interface RevealProps {
  /** The cat in the box, or null while the box is still opening. */
  cat: string | null;
  /** The stuck box's message, as when the connection dropped, which holds the box still in place of the slow line. */
  stuck?: React.ReactNode;
  /** A starter box's place in the three, like 1 of 3, over the card. The shop's box has none. */
  step?: string;
  /** The line beside the coat's colors once the cat is out. */
  line: React.ReactNode;
  /** The buttons once the cat is out. The first takes focus, so Enter presses it. */
  actions: React.ReactNode;
  /** A line under the buttons about what they did, like a wear that didn't save. */
  note?: React.ReactNode;
  /** Esc once the cat is out, or while the box is stuck. Esc on a reveal keeps the current look. */
  onEscape: () => void;
  /** The cat is out, with its sprite's middle, so the page can repaint from it. */
  onOut: (origin: WipeOrigin | null) => void;
}

/**
 * A box's reveal: the card over a scrim, with the box wiggling on its edge until the cat pops out.
 * @param props - The cat, the stuck box's message, the step, what shows once the cat is out, and the handlers
 * @returns The reveal, in a portal, where click, tap or space skips to the cat, and a box still opening after two
 *   seconds says it's taking its time
 */
export const Reveal: React.FC<RevealProps> = ({ cat, stuck: stuckLine, step, line, actions, note, onEscape, onOut }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLSpanElement>(null);
  const headingId = useId();
  // The skip line names what the screen offers: a tap on touch, and a click or space with a mouse and keyboard.
  const touch = useMediaQuery('(pointer: coarse)');
  const stuck = Boolean(stuckLine);
  const slow = useAfterDelay(cat === null && !stuck, SLOW_MS);
  const { phase, nudge, skip } = useRevealPhase(cat, stuck);
  // The cat once it's out of its box.
  const outCat = phase === 'out' ? cat : null;
  const out = outCat !== null;
  const info = cat ? CAST_BY_ID.get(cat) : undefined;

  const onOutRef = useRef(onOut);
  useEffect(() => {
    onOutRef.current = onOut;
  });

  // The account keeps the box's cat back while the box wiggles, so the page under the scrim never shows it first. A
  // layout effect, so the hold is in place before any answer can land.
  useLayoutEffect(() => holdBoxCats(), []);

  // The cat's art loads while the box still wiggles, so it hops as it comes out rather than once its art arrives.
  useEffect(() => {
    if (cat) warmSheet(cat);
  }, [cat]);

  useEffect(() => {
    if (!out) return;
    showBoxCat();
    const row = actionsRef.current;
    row?.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
    // A short window scrolls as far as the buttons need, then back up as far as the cat needs, but never so far the
    // buttons go. The repaint then starts from the cat where it sits.
    row?.scrollIntoView({ block: 'nearest' });
    catRef.current?.scrollIntoView({ block: 'nearest' });
    row?.scrollIntoView({ block: 'nearest' });
    onOutRef.current(middleOf(catRef.current));
  }, [out]);

  // A stuck box's Try again takes focus, so Enter presses it, and a retry hands focus back to the dialog, where space
  // skips again.
  useEffect(() => {
    if (stuck) openingRef.current?.querySelector<HTMLElement>('button, a')?.focus();
    else if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus({ preventScroll: true });
  }, [stuck]);

  return (
    <RevealShell
      dialogRef={dialogRef}
      label={out ? undefined : 'A box opening'}
      labelledBy={out ? headingId : undefined}
      onPress={out || stuck ? undefined : skip}
      onEscape={() => (out || stuck ? onEscape() : skip())}
      announce={out && info ? `${info.name}, ${info.coat}, ${info.rarity}. ${info.bio}` : ''}
    >
      <CatPerch align="center" borderless>
        {outCat ? (
          <span ref={catRef} className="block">
            <CatSprite id={outCat} pose="happy" move="hop" scale={SCALE} label={`${info?.name ?? outCat}, just out of the box`} />
          </span>
        ) : (
          <MysteryBox scale={SCALE} style={{ transform: `translateX(${nudge * SCALE}px)` }} />
        )}
      </CatPerch>
      {step && <p className="mb-2.5 font-mono text-label text-ink-3">{step}</p>}
      {outCat ? (
        <RevealCard cat={outCat} headingId={headingId} line={line} actions={actions} actionsRef={actionsRef} note={note} />
      ) : (
        <div ref={openingRef} className="flex flex-col gap-1">
          {/* Stays mounted while the box opens, so a slow line or a stuck box is announced as it appears. */}
          <LiveRegion>{stuck ? stuckLine : slow && <p className="text-small text-ink-3">{SLOW_LINE}</p>}</LiveRegion>
          {!stuck && <p className="text-label text-ink-3">{touch ? 'Tap to skip' : 'Click or press space to skip'}</p>}
        </div>
      )}
    </RevealShell>
  );
};
