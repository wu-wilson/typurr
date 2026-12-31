import React from 'react';

import { Dropdown } from './Dropdown';

import { formatLength } from '../../lib/format';

import { LENGTHS, MODE_NAMES, MODES } from '../../constants/typing';

import type { DropdownGroup } from './DropdownList';
import type { TestKind } from '../../types/test';

type Length = Pick<TestKind, 'mode' | 'length'>;

const TESTS: Length[] = MODES.flatMap((mode) => LENGTHS[mode].map((length) => ({ mode, length })));

const valueOf = ({ mode, length }: Length): string => `${mode} ${length}`;

const GROUPS: DropdownGroup[] = MODES.map((mode) => ({
  label: MODE_NAMES[mode].name,
  options: LENGTHS[mode].map((length) => ({ value: valueOf({ mode, length }), label: formatLength({ mode, length }) })),
}));

interface LengthDropdownProps {
  label: string;
  value: Length;
  onPick: (value: Length) => void;
  align?: 'start' | 'end';
}

export const LengthDropdown: React.FC<LengthDropdownProps> = ({ label, value, onPick, align }) => {
  const { unit } = MODE_NAMES[value.mode];
  const handlePick = (picked: string): void => {
    const test = TESTS.find((each) => valueOf(each) === picked);
    if (test) onPick(test);
  };

  return (
    <Dropdown label={label} spoken={`${label}, ${formatLength(value)}`} groups={GROUPS} value={valueOf(value)} onPick={handlePick} align={align}>
      <b className="font-mono font-normal text-ink">{value.length}</b>
      {unit}
    </Dropdown>
  );
};
