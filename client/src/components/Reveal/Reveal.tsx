import React, { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from 'react';

import { RevealCard } from './RevealCard';
import { REVEAL_SCALE, RevealShell } from './RevealShell';
import { warmSheet } from '../common/catMoves';
import { CatPerch } from '../common/CatPerch';
import { CatSprite, poseArt } from '../common/CatSprite';
import { LiveRegion } from '../common/LiveRegion';
import { MysteryBox } from '../common/MysteryBox';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { loadImage } from '../../hooks/useImageStatus';
import { useRevealPhase } from '../../hooks/useRevealPhase';
import { playSound } from '../../hooks/useSounds';
import { useTouch } from '../../hooks/useTouch';
import { usePlayer } from '../../store/player';

import { middleOf } from '../../lib/geometry';

import { CAST_BY_ID, catName } from '../../constants/cats';

import type { ScreenPoint } from '../../lib/geometry';

export const SLOW_MS = 2000;
export const SLOW_LINE = "Still opening (this one's taking its time).";

function scrollToCatKeepingButtons(cat: HTMLElement | null, buttons: HTMLElement | null): void {
  buttons?.scrollIntoView({ block: 'nearest' });
  cat?.scrollIntoView({ block: 'nearest' });
  buttons?.scrollIntoView({ block: 'nearest' });
}

interface RevealProps {
  cat: string | null;
  stuck?: React.ReactNode;
  step?: string;
  line: React.ReactNode;
  actions: React.ReactNode;
  note?: React.ReactNode;
  onEscape: () => void;
  onOut: (origin: ScreenPoint | null) => void;
}

export const Reveal: React.FC<RevealProps> = ({ cat, stuck: stuckLine, step, line, actions, note, onEscape, onOut }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLSpanElement>(null);
  const headingId = useId();
  const touch = useTouch();
  const stuck = Boolean(stuckLine);
  const slow = useAfterDelay(cat === null && !stuck, SLOW_MS);
  const { phase, nudge, skip } = useRevealPhase(cat, stuck);
  const outCat = phase === 'out' ? cat : null;
  const out = outCat !== null;
  const info = cat ? CAST_BY_ID.get(cat) : undefined;
  const details = info ? `, ${info.coat}, ${info.rarity}. ${info.bio}` : '';
  const [outFromStart] = useState(cat !== null);

  const handleOut = useEffectEvent(onOut);

  useLayoutEffect(() => usePlayer.getState().holdBoxCats(), []);

  useEffect(() => {
    if (nudge === 0 || slow) return;
    const hardShake = Math.abs(nudge) === 2;
    return playSound('boxShake', { volume: hardShake ? 1.5 : 1, speed: nudge < 0 ? 0.95 : 1.05 });
  }, [nudge]);

  useEffect(() => {
    if (!cat) return;
    warmSheet(cat);
    loadImage(poseArt(cat, 'happy')).catch(() => undefined);
  }, [cat]);

  useEffect(() => {
    if (!out) return;
    usePlayer.getState().showBoxCat();
    if (!outFromStart) playSound(info?.rarity === 'legendary' ? 'unlockLegendary' : 'unlock');
    const row = actionsRef.current;
    row?.querySelector('button')?.focus({ preventScroll: true });
    scrollToCatKeepingButtons(catRef.current, row);
    handleOut(middleOf(catRef.current));
  }, [out]);

  useEffect(() => {
    if (stuck) openingRef.current?.querySelector('button')?.focus();
    else if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus({ preventScroll: true });
  }, [stuck]);

  return (
    <RevealShell
      dialogRef={dialogRef}
      label={out ? undefined : 'A box opening'}
      labelledBy={out ? headingId : undefined}
      onPress={out || stuck ? undefined : skip}
      onEscape={() => (out || stuck ? onEscape() : skip())}
      announce={outCat ? `${catName(outCat)}${details}` : ''}
    >
      <CatPerch align="center" borderless>
        {outCat ? (
          <span ref={catRef} className="block">
            <CatSprite id={outCat} pose="happy" move="hop" scale={REVEAL_SCALE} label={`${catName(outCat)}, just out of the box`} />
          </span>
        ) : (
          <MysteryBox scale={REVEAL_SCALE} decorative style={{ transform: `translateX(${nudge * REVEAL_SCALE}px)` }} />
        )}
      </CatPerch>
      {step && <p className="mb-2.5 font-mono text-label text-ink-3">{step}</p>}
      {outCat ? (
        <RevealCard cat={outCat} headingId={headingId} line={line} actions={actions} actionsRef={actionsRef} note={note} />
      ) : (
        <div ref={openingRef} className="flex flex-col gap-1">
          <LiveRegion>{stuck ? stuckLine : slow && <p className="text-pretty text-small text-ink-3">{SLOW_LINE}</p>}</LiveRegion>
          {!stuck && <p className="text-label text-ink-3">{touch ? 'Tap to skip' : 'Click or press space to skip'}</p>}
        </div>
      )}
    </RevealShell>
  );
};
