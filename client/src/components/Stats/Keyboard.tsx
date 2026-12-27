import React from 'react';

import { heatStep, KEY_ROWS, keyLines } from './keyHeat';
import { KeyTip } from './KeyTip';

import type { KeyStat } from './keyHeat';
import type { TipSide } from './KeyTip';

const END_KEYS = 2;

function tipSide(keyIndex: number, keys: number): TipSide {
  if (keyIndex < END_KEYS) return 'belowStart';
  return keyIndex >= keys - END_KEYS ? 'belowEnd' : 'below';
}

const HEAT = {
  0: 'text-ink-3',
  1: 'bg-tint text-acc-t',
  2: 'bg-heat-2 text-heat-2-ink',
  3: 'bg-acc-t text-white',
} as const;

const LINE = { 0: 'shadow-line', 1: 'shadow-tint', 2: '', 3: '' } as const;

const INDENT = ['', 'pl-4', 'pl-8'];

const KEY = 'relative flex h-[30px] w-(--key) flex-none items-center justify-center rounded-sm font-mono text-[12px] leading-none';

const OPEN_RING = 'shadow-[0_0_0_2px_var(--surface),0_0_0_3.5px_var(--ink)]';

const FOCUS_RING = 'focus-visible:shadow-[0_0_0_2px_var(--surface),0_0_0_3.5px_var(--ink)] focus-visible:no-ring';

interface KeyboardProps {
  tricky: ReadonlyMap<string, KeyStat>;
  interactive: boolean;
  active: string | null;
  onActive: (key: string | null) => void;
}

export const Keyboard: React.FC<KeyboardProps> = ({ tricky, interactive, active, onActive }) => {
  const worst = Math.max(0, ...[...tricky.values()].map((stat) => stat.rate));

  return (
    <div className="relative z-tip flex flex-col gap-[5px] [--key:min(30px,calc((100cqw-45px)/10))] @container">
      {KEY_ROWS.map((row, rowIndex) => (
        <div key={row} className={`flex gap-[5px] ${INDENT[rowIndex]}`}>
          {[...row].map((key, keyIndex) => {
            const stat = tricky.get(key);
            const step = stat ? heatStep(stat, worst) : 0;
            if (!stat || !interactive) {
              return (
                <span key={key} aria-hidden="true" className={`${KEY} ${HEAT[step]} ${LINE[step]}`}>
                  {key}
                </span>
              );
            }
            const open = active === key;
            return (
              <button
                key={key}
                type="button"
                aria-label={keyLines(stat).join(', ')}
                onPointerEnter={(event) => event.pointerType === 'mouse' && onActive(key)}
                onPointerLeave={(event) => event.pointerType === 'mouse' && onActive(null)}
                onFocus={(event) => event.target.matches(':focus-visible') && onActive(key)}
                onClick={() => onActive(key)}
                onBlur={() => onActive(null)}
                className={`${KEY} scroll-mb-16 ${HEAT[step]} ${open ? OPEN_RING : LINE[step]} ${FOCUS_RING}`}
              >
                {key}
                {open && <KeyTip stat={stat} side={tipSide(keyIndex, row.length)} />}
              </button>
            );
          })}
        </div>
      ))}
      <span aria-hidden="true" className="ml-[72px] block h-[30px] w-[calc(var(--key)*6)] rounded-sm shadow-line" />
    </div>
  );
};
