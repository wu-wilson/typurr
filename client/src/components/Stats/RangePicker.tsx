import React from 'react';

import { RANGE_NAMES, RANGE_SHORT, RANGES } from './statsCopy';
import { Dropdown } from '../common/Dropdown';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import { counted } from '../../lib/format';

import type { Stats, StatsRange } from '../../types/api';

/** Names the picker, its sheet and its list. */
const LABEL = 'Show tests from';

interface RangePickerProps {
  range: StatsRange;
  /** Tests in each range of the combination picked, or null until they're known. */
  counts: Stats['counts'] | null;
  onChange: (range: StatsRange) => void;
}

/**
 * The stats' range picker, at the filter row's end, naming the range by its short name on a phone.
 * @param props - The range, the tests in each, so an empty range never surprises, and the change handler
 * @returns The control and its list while open, a sheet on a phone and a dropdown from desktop up
 */
export const RangePicker: React.FC<RangePickerProps> = ({ range, counts, onChange }) => {
  const phone = useBreakpoint() === 'phone';
  const options = RANGES.map((value) => ({
    value,
    label: RANGE_NAMES[value],
    detail: counts ? (counts[value] === 0 ? 'no tests' : counted(counts[value], 'test')) : undefined,
  }));

  const handlePick = (picked: string): void => {
    const next = RANGES.find((value) => value === picked);
    if (next) onChange(next);
  };

  return (
    <Dropdown
      label={LABEL}
      spoken={`${LABEL}, ${RANGE_NAMES[range]}`}
      groups={[{ options }]}
      value={range}
      onPick={handlePick}
      // A mode with no tests at all has no range to pick.
      disabled={counts?.all === 0}
      align="end"
    >
      {(phone ? RANGE_SHORT : RANGE_NAMES)[range]}
    </Dropdown>
  );
};
