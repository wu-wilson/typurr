import React, { memo } from 'react';

import { Countdown } from './Countdown';
import { LengthDropdown } from './LengthDropdown';
import { TestSheet } from './TestSheet';
import { Checkbox } from '../common/Checkbox';
import { Icon } from '../common/Icon';
import { IconButton } from '../common/IconButton';

import { useTestOptions } from '../../store/test';

import { MODE_NAMES, withExtras } from '../../constants/typing';

import type { Run } from './run';
import type { TestPhase } from '../../hooks/useTypingTest';

/**
 * Keeps focus on the words when a control in the header is pressed, so a phone's keyboard stays up.
 * @param event - The press
 */
function keepFocus(event: React.MouseEvent): void {
  event.preventDefault();
}

interface TestHeaderProps {
  run: Run;
  phase: TestPhase;
  phone: boolean;
  restart: () => void;
  /** Whether a phone's test sheet is open, which the test keeps so it can take focus back as the sheet closes. */
  sheetOpen: boolean;
  onSheetOpen: (open: boolean) => void;
}

/**
 * The words card's header row, memoized so only the countdown redraws as a test runs.
 * @param props - The test's run and phase, whether it's a phone, what restart does, and the test sheet's state
 * @returns The header row
 */
const TestHeaderView: React.FC<TestHeaderProps> = ({ run, phase, phone, restart, sheetOpen, onSheetOpen }) => {
  const pickLength = useTestOptions((state) => state.pickLength);
  const setPunctuation = useTestOptions((state) => state.setPunctuation);
  const setNumbers = useTestOptions((state) => state.setNumbers);
  const { kind } = run;
  const underWay = phase === 'running' || phase === 'paused';
  const unit = MODE_NAMES[kind.mode].unit;

  // A phone names the whole test on one button, which opens the test sheet. While a test is under way the options hide
  // and keep their place, so nothing moves.
  const options = phone ? (
    <button
      type="button"
      aria-label={`Test, ${kind.length} ${unit}${withExtras(kind)}`}
      aria-haspopup="dialog"
      aria-expanded={sheetOpen}
      onClick={() => onSheetOpen(true)}
      className="field-ring inline-flex h-11 min-w-0 items-center gap-2 rounded pl-3 pr-2.5 text-[14px] text-ink-2 shadow-strong"
    >
      <span className="min-w-0 truncate">
        <b className="mr-2 font-mono font-normal text-ink">{kind.length}</b>
        {unit}
        {withExtras(kind)}
      </span>
      <Icon name="down" size={14} className="text-ink-3" />
    </button>
  ) : (
    <>
      <LengthDropdown label="Test length" value={kind} onPick={({ mode, length }) => pickLength(mode, length)} />
      <Checkbox checked={kind.punctuation} onChange={setPunctuation}>
        Punctuation
      </Checkbox>
      <Checkbox checked={kind.numbers} onChange={setNumbers}>
        Numbers
      </Checkbox>
    </>
  );

  return (
    <div className="relative flex min-h-[52px] items-center gap-3.5 border-b border-line-soft py-1.5 pl-3 pr-2 md:min-h-14 md:py-2.5 md:pl-5 md:pr-3.5">
      <div className={`flex min-w-0 items-center gap-4 ${underWay ? 'invisible' : ''}`}>{options}</div>
      <div className="ml-auto flex flex-none items-center gap-1.5">
        {underWay && <Countdown run={run} running={phase === 'running'} />}
        <IconButton icon="restart" label="Restart test" onMouseDown={keepFocus} onClick={restart} />
      </div>
      {phone && <TestSheet open={sheetOpen} onClose={() => onSheetOpen(false)} kind={kind} />}
    </div>
  );
};

/**
 * The words card's header row: the test's options, or the countdown while a test is under way, then restart.
 * @param props - The test's run and phase, whether it's a phone, what restart does, and the test sheet's state
 * @returns The header row
 */
export const TestHeader = memo(TestHeaderView);
