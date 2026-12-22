import React from 'react';

import { Dropdown } from '../common/Dropdown';

import { formatLength, LENGTHS, MODE_NAMES, MODES } from '../../constants/typing';

import type { DropdownGroup } from '../common/DropdownList';
import type { TestKind } from '../../types/test';

/** A test's mode and length, which the dropdown picks. */
type Length = Pick<TestKind, 'mode' | 'length'>;

/** Every test the dropdown offers, which a pick is read back from. */
const TESTS: Length[] = MODES.flatMap((mode) => LENGTHS[mode].map((length) => ({ mode, length })));

/**
 * A test's value in the list.
 * @param test - The mode and length
 * @returns Like time 30
 */
const valueOf = ({ mode, length }: Length): string => `${mode} ${length}`;

/** The tests grouped by mode, each with its unit in full, so 30 never has to be decoded. */
const GROUPS: DropdownGroup[] = MODES.map((mode) => ({
  label: MODE_NAMES[mode].name,
  options: LENGTHS[mode].map((length) => ({ value: valueOf({ mode, length }), label: formatLength({ mode, length }) })),
}));

interface LengthDropdownProps {
  /** Names the list and leads the trigger's spoken name, like Test length or Default test. */
  label: string;
  value: Length;
  onPick: (value: Length) => void;
  align?: 'start' | 'end';
}

/**
 * The length dropdown: the test in full, like 30 seconds, opening every mode's lengths.
 * @param props - The list's name, the current test, the pick handler and the menu's side
 * @returns The trigger and its list while open
 */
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
