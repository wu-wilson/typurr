import React, { useEffect, useState } from 'react';

import { Keyboard } from './Keyboard';
import { KEY_MAP_TESTS, trickyKeys, worstKeys } from './keyHeat';
import { earlyGuess, fillsIn } from './statsCopy';
import { ToughKeys } from './ToughKeys';
import { Card } from '../common/Card';
import { Message } from '../common/Message';

import { useEscape } from '../../hooks/useEscape';
import { useTouch } from '../../hooks/useTouch';

import type { Stats, StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

/** How far the key map has come: loading, nothing at all, nothing in this mode, an early guess, or the full map. */
type MapState = 'loading' | 'empty' | 'none' | 'early' | 'ready';

/**
 * Works out how far the key map has come.
 * @param stats - The stats, or null while they load
 * @param empty - Whether there are no tests in any mode yet
 * @returns The map's state
 */
function mapState(stats: Stats | null, empty: boolean): MapState {
  if (empty) return 'empty';
  if (!stats) return 'loading';
  if (stats.testCount === 0) return 'none';
  return stats.testCount < KEY_MAP_TESTS ? 'early' : 'ready';
}

/**
 * Titles the key map.
 * @param state - How far the map has come
 * @param range - The range it says the map fills in over
 * @returns What it shows, or with no tests in the range, when it fills in
 */
function mapTitle(state: MapState, range: StatsRange): string {
  if (state === 'empty') return 'Keys that trip you up show up here';
  return state === 'none' ? fillsIn(range) : 'Keys that trip you up';
}

interface KeyMapProps {
  kind: TestKind;
  range: StatsRange;
  /** The combination's stats over the range, or null while they load. */
  stats: Stats | null;
  /** No tests in any mode yet, so the map is only a preview. */
  empty?: boolean;
}

/**
 * Keys that trip you up, as a card: the keyboard in heat steps, then the five worst keys as numbers.
 * @param props - The combination, the range, its stats, drawn faded while null, and whether there are no tests at all,
 *   when the keys are plain
 * @returns The key map's card, an early guess with under five tests in the range
 */
export const KeyMap: React.FC<KeyMapProps> = ({ kind, range, stats, empty = false }) => {
  // A key on the map opens its tip on hover or focus, and a row in the list on a tap, each on its own. The keys are too
  // small for a finger, so on a touch screen only the list opens tips.
  const [hovered, setHovered] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const touch = useTouch();
  const state = mapState(stats, empty);
  // A mode with no tests at all says when the map fills in for the mode, as its chart does, whatever the range.
  const titleRange = stats?.counts.all === 0 ? 'all' : range;
  const tricky = trickyKeys(stats?.keys ?? {});
  const rows = state === 'ready' || state === 'early' ? worstKeys(tricky) : [];
  // A key or row that stops being a control, as stats that change under it do, takes its tip with it, so it never comes
  // back open with the pointer long gone, and Esc is free again.
  if (hovered !== null && !(state === 'ready' && !touch && tricky.has(hovered))) setHovered(null);
  if (picked !== null && !rows.some((stat) => stat.key === picked)) setPicked(null);
  useEscape(() => {
    setHovered(null);
    setPicked(null);
  }, hovered !== null || picked !== null);

  // A tapped row's tip stays until a tap lands somewhere else.
  useEffect(() => {
    if (picked === null) return;
    const close = (event: PointerEvent): void => {
      if (!(event.target instanceof Element) || !event.target.closest('[aria-expanded="true"]')) setPicked(null);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [picked]);

  return (
    <Card className="min-w-0">
      <section aria-label="Keys that trip you up" className={`flex flex-col p-3.5 md:px-5 md:py-[18px] ${state === 'loading' ? 'opacity-35' : ''}`}>
        <h2 className="text-balance text-section max-md:text-[15px]">{mapTitle(state, titleRange)}</h2>
        <div className="mt-[22px]">
          <Keyboard tricky={state === 'ready' ? tricky : new Map()} interactive={!touch} active={hovered} onActive={setHovered} />
        </div>
        {state === 'early' && (
          <Message tone="news" title={fillsIn(range)} className="mt-3.5">
            {earlyGuess(stats?.testCount ?? 0, kind, range)}
          </Message>
        )}
        {rows.length > 0 && <ToughKeys keys={rows} active={picked} onActive={setPicked} />}
        {/* A full map with nothing missed twice stays plain, so it says why too. */}
        {(state === 'early' || (state === 'ready' && rows.length === 0)) && (
          <p className="mt-2.5 text-pretty text-label text-ink-3">Only keys missed more than once show up.</p>
        )}
      </section>
    </Card>
  );
};
