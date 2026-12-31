import React from 'react';

import { Checkbox } from '../common/Checkbox';
import { lengthOptions } from '../common/lengthOptions';
import { Segmented } from '../common/Segmented';
import { Sheet } from '../common/Sheet';

import { useTestOptions } from '../../store/test';

import { LENGTHS, MODE_OPTIONS } from '../../constants/typing';

import type { Mode, TestKind } from '../../types/test';

interface SheetRowProps {
  label: string;
  children: React.ReactNode;
}

const SheetRow: React.FC<SheetRowProps> = ({ label, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 py-2">
    <span className="text-phone">{label}</span>
    {children}
  </div>
);

interface TestSheetProps {
  open: boolean;
  onClose: () => void;
  kind: TestKind;
}

export const TestSheet: React.FC<TestSheetProps> = ({ open, onClose, kind }) => {
  const pickLength = useTestOptions((state) => state.pickLength);
  const setPunctuation = useTestOptions((state) => state.setPunctuation);
  const setNumbers = useTestOptions((state) => state.setNumbers);
  const handleMode = (mode: Mode): void => {
    const [, startingLength] = LENGTHS[mode];
    if (mode !== kind.mode) pickLength(mode, startingLength);
  };
  const lengthLabel = kind.mode === 'time' ? 'Seconds' : 'Words';

  return (
    <Sheet open={open} onClose={onClose} title="Test">
      <div className="flex flex-col">
        <SheetRow label="Mode">
          <Segmented label="Mode" large value={kind.mode} options={MODE_OPTIONS} onChange={handleMode} />
        </SheetRow>
        <SheetRow label={lengthLabel}>
          <Segmented
            label={lengthLabel}
            mono
            large
            value={String(kind.length)}
            options={lengthOptions(kind.mode)}
            onChange={(length) => pickLength(kind.mode, Number(length))}
          />
        </SheetRow>
        <hr className="mx-1 my-1.5 border-line-soft" />
        <div className="flex flex-col px-1">
          <Checkbox checked={kind.punctuation} onChange={setPunctuation}>
            Punctuation
          </Checkbox>
          <Checkbox checked={kind.numbers} onChange={setNumbers}>
            Numbers
          </Checkbox>
        </div>
        <p className="mt-2.5 px-1 text-pretty text-small text-ink-3">Changes apply at once. Your default lives in Settings.</p>
      </div>
    </Sheet>
  );
};
