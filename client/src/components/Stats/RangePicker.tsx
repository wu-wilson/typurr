import React from 'react';

import { RANGE_NAMES, RANGE_SHORT, RANGES } from './statsCopy';
import { Dropdown } from '../common/Dropdown';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import { counted } from '../../lib/format';

import type { Stats, StatsRange } from '../../types/api';

const LABEL = 'Show tests from';

interface RangePickerProps {
  range: StatsRange;
  counts: Stats['counts'] | null;
  onChange: (range: StatsRange) => void;
}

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
      disabled={counts?.all === 0}
      align="end"
    >
      {(phone ? RANGE_SHORT : RANGE_NAMES)[range]}
    </Dropdown>
  );
};
