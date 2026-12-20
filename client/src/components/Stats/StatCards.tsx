import React from 'react';

import { RANGE_NAMES, rangeCount, whenAgo } from './statsCopy';
import { Card } from '../common/Card';
import { counted } from '../Notices/copy';
import { formatSpeed, formatTenths } from '../Results/format';
import { Figure } from '../Results/ResultStat';

import { CAST_BY_ID } from '../../constants/cats';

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
 * @param stats - The range's stats
 * @returns Like up 4 from the 10 before, or the tests so far while there are none before the last 10
 */
function change(stats: Stats): string {
  const before = stats.testCount - WINDOW;
  if (!stats.last10 || stats.previous10Wpm === null || before <= 0) return `${counted(stats.testCount, 'test')} so far`;
  const diff = Math.round(stats.last10.wpm) - Math.round(stats.previous10Wpm);
  const window = `the ${Math.min(WINDOW, before)} before`;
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
  const { best, last10 } = stats;
  if (!best || !last10) return null;
  const full = stats.testCount >= WINDOW;
  const window = full ? `last ${WINDOW} tests` : rangeCount(range, stats.testCount).toLowerCase();
  const cat = best.catId ? CAST_BY_ID.get(best.catId)?.name : undefined;
  return [
    { label: 'best', value: formatSpeed(best.wpm), unit: 'wpm', detail: `${whenAgo(best.finishedAt)}${cat ? `, with ${cat}` : ''}` },
    { label: full ? `last ${WINDOW}` : RANGE_NAMES[range].toLowerCase(), value: formatSpeed(last10.wpm), unit: 'wpm', detail: change(stats) },
    { label: 'accuracy', value: formatTenths(last10.accuracy), unit: '%', detail: window },
    { label: 'consistency', value: String(Math.round(last10.consistency)), unit: '%', detail: window },
  ];
}

/** The cards' labels, which hold their places while the numbers load. */
const LABELS = ['best', `last ${WINDOW}`, 'accuracy', 'consistency'];

/** A quiet bar in a line's place while the numbers load, as tall as the line. */
const BAR = 'block h-[1lh] max-w-full rounded-xs bg-wash';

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
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
      {LABELS.map((label, index) => {
        const card = values?.[index];
        return (
          <Card key={label} className="flex min-w-0 flex-col gap-1.5 px-[18px] py-4 [container-type:inline-size]">
            <span className="text-label text-ink-3">{card?.label ?? label}</span>
            {stats && !card ? (
              <span className="text-body text-ink-3">none yet</span>
            ) : (
              <>
                <span className="font-mono text-stat">
                  {card ? (
                    <>
                      <Figure value={card.value} />
                      <small className="ml-1 font-sans text-small font-normal tracking-normal text-ink-3">{card.unit}</small>
                    </>
                  ) : (
                    <span className={`${BAR} w-[90px]`} />
                  )}
                </span>
                {/* The first two lines run longest, a best's date and cat and how the last 10 moved, so on a narrow card
                    they keep room to wrap, and their row keeps its height as the numbers come in. */}
                <span className={`text-label text-ink-3 ${index < 2 ? '[@container(max-width:230px)]:min-h-[2lh]' : ''}`}>
                  {card ? card.detail : <span className={`${BAR} w-[120px]`} />}
                </span>
              </>
            )}
          </Card>
        );
      })}
    </div>
  );
};
