import React from 'react';

import { RANGE_NAMES, rangeCount, whenAgo } from './statsCopy';
import { Card } from '../common/Card';
import { Figure } from '../Results/ResultStat';

import { counted, formatSpeed, formatTenths } from '../../lib/format';

import { catName } from '../../constants/cats';

import type { Stats, StatsRange } from '../../types/api';

/** Tests each of the last ten's windows holds. */
const WINDOW = 10;

/** One card's number, unit and the line under it. */
interface CardValue {
  label: string;
  value: string;
  unit: string;
  detail: string;
}

/**
 * Says how the last 10's speed moved against the tests before them.
 * @param count - Tests in the range
 * @param last - The last 10's average wpm
 * @param previous - The average wpm of up to 10 tests before them, or null when there are none
 * @returns Like up 4 from the 10 before, or the tests so far while there are none before the last 10
 */
function change(count: number, last: number, previous: number | null): string {
  if (previous === null) return `${counted(count, 'test')} so far`;
  const diff = Math.round(last) - Math.round(previous);
  const before = Math.min(WINDOW, count - WINDOW);
  const window = before === 1 ? 'the one before' : `the ${before} before`;
  if (diff === 0) return `level with ${window}`;
  return `${diff > 0 ? 'up' : 'down'} ${Math.abs(diff)} from ${window}`;
}

/**
 * Works out the four headline numbers, each with what it's measured over and how it's moving.
 * @param stats - The range's stats
 * @param range - The range, which names the second card, and the window under accuracy and consistency with its count,
 *   in place of the last 10 when it holds fewer
 * @returns The cards' values, or null with no tests in the range
 */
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

/** The cards' labels, which hold their places while the numbers load. */
const LABELS = ['best', `last ${WINDOW}`, 'accuracy', 'consistency'];

/** A quiet bar in a line's place while the numbers load, as tall as the line. */
const BAR = 'block h-lh max-w-full rounded-xs bg-wash';

interface StatCardsProps {
  /** The combination's stats over the range, or null while they load. */
  stats: Stats | null;
  range: StatsRange;
}

/**
 * The four headline numbers over the range, as cards: the best, the last 10, accuracy and consistency.
 * @param props - The stats, or null while loading, when the labels stay and the lines under them hold quiet bars, so
 *   the cards keep their height, and their range
 * @returns The cards, two by two on a phone and in a row from desktop up, saying none yet in words for a range with no
 *   tests, never a zero that reads as a score
 */
export const StatCards: React.FC<StatCardsProps> = ({ stats, range }) => {
  const values = stats && cardValues(stats, range);

  return (
    <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
      {LABELS.map((label, index) => {
        const card = values?.[index];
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
                      {/* Larger text can leave no room beside the figure, so its unit may drop under it. */}
                      <wbr />
                      <small className="ml-1 font-sans text-small font-normal tracking-normal text-ink-3">{card.unit}</small>
                    </>
                  ) : (
                    <span className={`${BAR} w-[90px]`} />
                  )}
                </dd>
                {/* The first two lines run longest, a best's date and cat and how the last 10 moved, so on a narrow card
                    they keep room to wrap, and their row keeps its height as the numbers come in. */}
                <dd className={`text-balance text-label text-ink-3 ${index < 2 ? '[@container(max-width:230px)]:min-h-[2lh]' : ''}`}>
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
