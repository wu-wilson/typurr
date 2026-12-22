import React from 'react';

import { heatStep, KEY_ROWS, keyLines } from './keyHeat';
import { KeyTip } from './KeyTip';

import type { KeyStat } from './keyHeat';
import type { TipSide } from './KeyTip';

/** Keys at each end of a row whose tip lines up with the key rather than centering on it, so it stays over the map. */
const END_KEYS = 2;

/**
 * Picks where a key's tip opens under it.
 * @param keyIndex - The key's place in its row
 * @param keys - Keys in the row
 * @returns Centered, or lined up with the key's outer edge near either end of the row
 */
function tipSide(keyIndex: number, keys: number): TipSide {
  if (keyIndex < END_KEYS) return 'belowStart';
  return keyIndex >= keys - END_KEYS ? 'belowEnd' : 'below';
}

/** A key's fill and text per heat step: plain, the look's tint, the warm middle step, then the accent's text color. */
const HEAT = {
  0: 'text-ink-3',
  1: 'bg-tint text-acc-t',
  2: 'bg-heat-2 text-heat-2-ink',
  // White reads on the accent's text color in every look, as a checked box's tick does, and it stands clear of the
  // middle step even where the accent itself is light.
  3: 'bg-acc-t text-white',
} as const;

/** The 1px inset line a plain key and the tint step draw, which an open key's ring takes the place of. */
const LINE = { 0: 'shadow-line', 1: 'shadow-tint', 2: '', 3: '' } as const;

/** Each row's indent, 16px more a row, like a real keyboard's stagger. */
const INDENT = ['', 'pl-4', 'pl-8'];

/** A key's size: 30px, narrower on a phone so the ten-key row always fits its card. */
const KEY = 'relative flex h-[30px] w-(--key) flex-none items-center justify-center rounded-sm font-mono text-[12px] leading-none';

/** The hovered or focused key's ring, outside a gap in the card's white. */
const OPEN = 'shadow-[0_0_0_2px_var(--surface),0_0_0_3.5px_var(--ink)]';

/** The same ring on a key focused from the keyboard, which keeps it once Esc closes the tip. */
const FOCUSED = 'focus-visible:shadow-[0_0_0_2px_var(--surface),0_0_0_3.5px_var(--ink)] focus-visible:no-ring';

interface KeyboardProps {
  /** The tricky keys, painted in heat steps. Empty draws a plain map. */
  tricky: ReadonlyMap<string, KeyStat>;
  /** Tricky keys open their numbers on hover or focus. On a touch screen they don't, and the list below gives them. */
  interactive: boolean;
  /** The key whose tip is open. */
  active: string | null;
  onActive: (key: string | null) => void;
}

/**
 * The key map: three staggered letter rows over a space bar, each tricky key in one of three heat steps.
 * @param props - The tricky keys, whether hovering or focusing one rings it and opens its numbers, and the open tip
 * @returns The keyboard
 */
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
                // Only focus that shows its ring opens it, since the window hands focus back to a key clicked earlier when
                // it comes forward again. The click is for a tap on a touch laptop, where nothing hovers.
                onFocus={(event) => event.target.matches(':focus-visible') && onActive(key)}
                onClick={() => onActive(key)}
                onBlur={() => onActive(null)}
                // A scroll to it leaves room for its tip under it.
                className={`${KEY} scroll-mb-16 ${HEAT[step]} ${open ? OPEN : LINE[step]} ${FOCUSED}`}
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
