import React, { useEffect, useState } from 'react';

import { Keyboard } from './Keyboard';
import { KEY_MAP_TESTS, trickyKeys, worstKeys } from './keyHeat';
import { earlyGuess, fillsIn } from './statsCopy';
import { ToughKeys } from './ToughKeys';
import { ButtonLink } from '../common/Button';
import { Card } from '../common/Card';
import { Message } from '../common/Message';

import { useEscape } from '../../hooks/useEscape';
import { useTouch } from '../../hooks/useTouch';

import type { Stats, StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

type MapState = 'loading' | 'empty' | 'none' | 'early' | 'ready';

function mapState(stats: Stats | null, empty: boolean): MapState {
  if (empty) return 'empty';
  if (!stats) return 'loading';
  if (stats.testCount === 0) return 'none';
  return stats.testCount < KEY_MAP_TESTS ? 'early' : 'ready';
}

function mapTitle(state: MapState, range: StatsRange): string {
  if (state === 'empty') return 'Keys that trip you up show up here';
  return state === 'none' ? fillsIn(range) : 'Keys that trip you up';
}

interface KeyMapProps {
  kind: TestKind;
  range: StatsRange;
  stats: Stats | null;
  empty?: boolean;
}

export const KeyMap: React.FC<KeyMapProps> = ({ kind, range, stats, empty = false }) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const touch = useTouch();
  const state = mapState(stats, empty);
  const neverTried = stats?.counts.all === 0;
  const titleRange = neverTried ? 'all' : range;
  const tricky = trickyKeys(stats?.keys ?? {});
  const rows = state === 'ready' || state === 'early' ? worstKeys(tricky) : [];
  const opensOnHover = (key: string): boolean => state === 'ready' && !touch && tricky.has(key);
  if (hovered !== null && !opensOnHover(hovered)) setHovered(null);
  if (picked !== null && !rows.some((stat) => stat.key === picked)) setPicked(null);
  useEscape(() => {
    setHovered(null);
    setPicked(null);
  }, hovered !== null || picked !== null);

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
        {(state === 'early' || (state === 'ready' && rows.length === 0)) && (
          <p className="mt-2.5 text-pretty text-label text-ink-3">Only keys missed more than once show up.</p>
        )}
        {rows.length > 0 && (
          <ButtonLink to="/" state={{ test: kind, practiceLetters: rows.map(({ key }) => key) }} variant="secondary" full className="mt-3.5 max-md:min-h-11">
            Practice these keys
          </ButtonLink>
        )}
      </section>
    </Card>
  );
};
