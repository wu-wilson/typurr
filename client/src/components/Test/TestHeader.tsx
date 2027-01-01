import React, { memo } from 'react';

import { Countdown } from './Countdown';
import { TestSheet } from './TestSheet';
import { Checkbox } from '../common/Checkbox';
import { Icon } from '../common/Icon';
import { IconButton } from '../common/IconButton';
import { LengthDropdown } from '../common/LengthDropdown';

import { useTestOptions } from '../../store/test';

import { modePhrase, withExtras } from '../../lib/format';

import { MODE_NAMES } from '../../constants/typing';

import type { Run } from './run';
import type { TestPhase } from '../../hooks/useTypingTest';
import type { TestKind } from '../../types/test';

function keepFocus(event: React.MouseEvent): void {
  event.preventDefault();
}

const KindName: React.FC<{ kind: TestKind }> = ({ kind }) => (
  <span className="text-left text-pretty leading-[1.25]">
    <b className="mr-2 font-mono font-normal text-ink">{kind.length}</b>
    {MODE_NAMES[kind.mode].unit}
    {withExtras(kind)}
  </span>
);

interface TestHeaderProps {
  run: Run;
  phase: TestPhase;
  phone: boolean;
  restart: () => void;
  sheetOpen: boolean;
  onSheetOpen: (open: boolean) => void;
}

const TestHeaderView: React.FC<TestHeaderProps> = ({ run, phase, phone, restart, sheetOpen, onSheetOpen }) => {
  const pickLength = useTestOptions((state) => state.pickLength);
  const setPunctuation = useTestOptions((state) => state.setPunctuation);
  const setNumbers = useTestOptions((state) => state.setNumbers);
  const { kind } = run;
  const kindFixed = run.challenge !== null || run.rematch !== null;
  const underWay = phase === 'running' || phase === 'paused';

  const pickers = phone ? (
    <button
      type="button"
      aria-label={`Test, ${modePhrase(kind)}`}
      aria-haspopup="dialog"
      aria-expanded={sheetOpen}
      onClick={() => onSheetOpen(true)}
      className="field-ring inline-flex min-h-11 min-w-0 items-center gap-2 rounded py-1 pl-3 pr-2.5 text-ink-2 shadow-strong"
    >
      <KindName kind={kind} />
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
    <div className="relative flex items-center gap-3.5 border-b border-line-soft py-1.5 pl-3 pr-2 md:min-h-14 md:py-2.5 md:pl-5 md:pr-3.5">
      <div className={`flex min-w-0 items-center gap-4 ${underWay ? 'invisible' : ''}`}>
        {kindFixed ? (
          <p className="flex min-h-11 items-center pl-1 text-ink-2 md:min-h-8">
            <KindName kind={kind} />
          </p>
        ) : (
          pickers
        )}
      </div>
      <div className="ml-auto flex w-11 flex-none items-center justify-end gap-1.5 md:w-8">
        {underWay && <Countdown run={run} running={phase === 'running'} />}
        <IconButton icon="restart" label="Restart test" onMouseDown={keepFocus} onClick={restart} />
      </div>
      {phone && !kindFixed && <TestSheet open={sheetOpen} onClose={() => onSheetOpen(false)} kind={kind} />}
    </div>
  );
};

export const TestHeader = memo(TestHeaderView);
