import React from 'react';

import { RangePicker } from './RangePicker';
import { Checkbox } from '../common/Checkbox';
import { Segmented } from '../common/Segmented';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import { LENGTHS, lengthOptions, MODE_OPTIONS } from '../../constants/typing';

import type { Stats, StatsRange } from '../../types/api';
import type { Mode, TestKind } from '../../types/test';

/**
 * Switches the combination to another mode, keeping its length's place along the segments.
 * @param kind - The combination
 * @param mode - The mode to switch to
 * @returns The combination in that mode, at the length in the same place, or the last where it has fewer
 */
function switchMode(kind: TestKind, mode: Mode): TestKind {
  const lengths = LENGTHS[mode];
  const place = LENGTHS[kind.mode].indexOf(kind.length);
  return { ...kind, mode, length: lengths[Math.min(place, lengths.length - 1)] };
}

interface StatsFiltersProps {
  kind: TestKind;
  onKind: (kind: TestKind) => void;
  range: StatsRange;
  /** Tests in each range of the combination picked, or null until they're known. */
  counts: Stats['counts'] | null;
  onRange: (range: StatsRange) => void;
}

/**
 * Stats' filter row: the mode and its lengths, then With punctuation and With numbers, and the range at the right.
 * @param props - The combination, the range, the tests in each range and the change handlers
 * @returns The filters, in one row from desktop up and two on a phone, or more where a narrow one wraps them
 */
export const StatsFilters: React.FC<StatsFiltersProps> = ({ kind, onKind, range, counts, onRange }) => {
  // Punctuation and numbers each change a test enough to deserve bests of their own. A phone names their checkboxes as
  // the test's own do, so they and the range share a row.
  const phone = useBreakpoint() === 'phone';

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-y-3">
      <Segmented label="Mode" options={MODE_OPTIONS} value={kind.mode} onChange={(mode) => onKind(switchMode(kind, mode))} />
      <Segmented label="Length" mono options={lengthOptions(kind.mode)} value={String(kind.length)} onChange={(length) => onKind({ ...kind, length: Number(length) })} />
      {/* A phone breaks the row after the segments, and desktop divides them from the checkboxes. */}
      <span aria-hidden="true" className="h-2 basis-full md:mx-1.5 md:h-5 md:w-px md:basis-auto md:bg-line" />
      <Checkbox checked={kind.punctuation} onChange={(punctuation) => onKind({ ...kind, punctuation })} className="mr-0.5">
        {phone ? 'Punctuation' : 'With punctuation'}
      </Checkbox>
      <Checkbox checked={kind.numbers} onChange={(numbers) => onKind({ ...kind, numbers })}>
        {phone ? 'Numbers' : 'With numbers'}
      </Checkbox>
      <div className="ml-auto">
        <RangePicker range={range} counts={counts} onChange={onRange} />
      </div>
    </div>
  );
};
