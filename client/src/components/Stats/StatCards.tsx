import React from 'react';

import { RANGE_NAMES, rangeCount, whenAgo } from './statsCopy';
import { Card } from '../common/Card';
import { Figure } from '../Results/ResultStat';

import { counted, formatSpeed, formatTenths } from '../../lib/format';

import { catName } from '../../constants/cats';

import type { Stats, StatsRange } from '../../types/api';

const WINDOW = 10;

interface CardValue {
  label: string;
  value: string;
  unit: string;
  detail: string;
}

function change(count: number, last: number, previous: number | null): string {
  if (previous === null) return `${counted(count, 'test')} so far`;
  const diff = Math.round(last) - Math.round(previous);
  const before = Math.min(WINDOW, count - WINDOW);
  const window = before === 1 ? 'the one before' : `the ${before} before`;
  if (diff === 0) return `level with ${window}`;
  return `${diff > 0 ? 'up' : 'down'} ${Math.abs(diff)} from ${window}`;
}

function cardValues(stats: Stats, range: StatsRange): CardValue[] | null {
  const { testCount, best, last10, previous10Wpm } = stats;
  if (!best || !last10) return null;
  const full = testCount >= WINDOW;
  const window = full ? `last ${WINDOW} tests` : rangeCount(range, testCount).toLowerCase();
  const cat = best.catId ? catName(best.catId) : undefined;
  return [
    { label: 'best', value: formatSpeed(best.wpm), unit: 'wpm', detail: `${whenAgo(best.finishedAt)}${cat ? `, with ${cat}` : ''}` },
    { label: full ? `last ${WINDOW}` : RANGE_NAMES[range].toLowerCase(), value: formatSpeed(last10.wpm), unit: 'wpm', detail: change(testCount, last10.wpm, previous10Wpm) },
    { label: 'accuracy', value: formatTenths(last10.accuracy), unit: '%', detail: window },
    { label: 'consistency', value: String(Math.round(last10.consistency)), unit: '%', detail: window },
  ];
}

const LABELS = ['best', `last ${WINDOW}`, 'accuracy', 'consistency'];

const BAR = 'block h-lh max-w-full rounded-xs bg-wash';

interface StatCardsProps {
  stats: Stats | null;
  range: StatsRange;
}

export const StatCards: React.FC<StatCardsProps> = ({ stats, range }) => {
  const values = stats && cardValues(stats, range);

  return (
    <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
      {LABELS.map((label, index) => {
        const card = values?.[index];
        const longDetail = index < 2;
        return (
          <Card key={label} className="flex min-w-0 flex-col gap-1.5 px-[18px] py-4 @container">
            <dt className="text-label text-ink-3">{card?.label ?? label}</dt>
            {stats && !card ? (
              <dd className="text-body text-ink-3">none yet</dd>
            ) : (
              <>
                <dd className="font-mono text-stat">
                  {card ? (
                    <>
                      <Figure value={card.value} />
                      <wbr />
                      <small className="ml-1 font-sans text-small font-normal tracking-normal text-ink-3">{card.unit}</small>
                    </>
                  ) : (
                    <span className={`${BAR} w-[90px]`} />
                  )}
                </dd>
                <dd className={`text-balance text-label text-ink-3 ${longDetail ? '[@container(max-width:230px)]:min-h-[2lh]' : ''}`}>
                  {card ? card.detail : <span className={`${BAR} w-[120px]`} />}
                </dd>
              </>
            )}
          </Card>
        );
      })}
    </dl>
  );
};
