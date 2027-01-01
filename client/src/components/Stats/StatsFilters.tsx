import React from 'react';

import { RangePicker } from './RangePicker';
import { Checkbox } from '../common/Checkbox';
import { lengthOptions } from '../common/lengthOptions';
import { Segmented } from '../common/Segmented';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import { LENGTHS, MODE_OPTIONS } from '../../constants/typing';

import type { Stats, StatsRange } from '../../types/api';
import type { Mode, TestKind } from '../../types/test';

function switchMode(kind: TestKind, mode: Mode): TestKind {
  const lengths = LENGTHS[mode];
  const place = LENGTHS[kind.mode].findIndex((length) => length === kind.length);
  return { ...kind, mode, length: lengths[Math.min(place, lengths.length - 1)] };
}

interface StatsFiltersProps {
  kind: TestKind;
  onKind: (kind: TestKind) => void;
  range: StatsRange;
  counts: Stats['counts'] | null;
  onRange: (range: StatsRange) => void;
}

export const StatsFilters: React.FC<StatsFiltersProps> = ({ kind, onKind, range, counts, onRange }) => {
  const phone = useBreakpoint() === 'phone';

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-y-3">
      <div className="flex flex-wrap gap-x-2 gap-y-3 max-md:mb-3 max-md:basis-full">
        <Segmented label="Mode" options={MODE_OPTIONS} value={kind.mode} onChange={(mode) => onKind(switchMode(kind, mode))} />
        <Segmented label="Length" mono options={lengthOptions(kind.mode)} value={String(kind.length)} onChange={(length) => onKind({ ...kind, length: Number(length) })} />
      </div>
      <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-line max-md:hidden" />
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
