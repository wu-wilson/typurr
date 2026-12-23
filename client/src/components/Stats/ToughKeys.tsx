import React from 'react';

import { barWidth, keyLines, percent } from './keyHeat';
import { KeyTip } from './KeyTip';

import { useIntoView } from '../../hooks/useIntoView';

import type { KeyStat } from './keyHeat';

interface ToughKeysProps {
  /** The worst keys, worst first. */
  keys: KeyStat[];
  /** The key whose tip is open. */
  active: string | null;
  onActive: (key: string | null) => void;
}

/**
 * The five toughest keys again as numbers, for anyone who can't read the shading.
 * @param props - The worst keys and the open tip
 * @returns The list, each row the key, a bar and its error rate, opening the key's numbers under it on a tap, which is
 *   how a phone reads the map
 */
export const ToughKeys: React.FC<ToughKeysProps> = ({ keys, active, onActive }) => {
  const openRef = useIntoView<HTMLButtonElement>(active);

  return (
    <div className="mt-3.5 flex flex-col">
      {keys.map((stat) => {
        const open = active === stat.key;
        return (
          <button
            key={stat.key}
            ref={open ? openRef : undefined}
            type="button"
            aria-label={keyLines(stat).join(', ')}
            aria-expanded={open}
            onClick={() => onActive(open ? null : stat.key)}
            // A scroll to it leaves room for its tip under it.
            className={`relative flex min-h-8 scroll-mb-16 items-center gap-2.5 border-t border-line-soft text-left text-small max-md:min-h-11 pointer-coarse:min-h-11 ${open ? 'bg-wash' : ''}`}
          >
            {/* An open row takes the wash, so its key turns white and keeps its box. */}
            <b className={`flex min-h-[22px] w-6 flex-none items-center justify-center rounded-xs font-mono font-normal ${open ? 'bg-surface' : 'bg-wash'}`}>{stat.key}</b>
            <span className="h-1 flex-1 overflow-hidden rounded-2xs bg-line-soft">
              <i className="block h-full bg-acc" style={{ width: `${barWidth(stat.rate)}%` }} />
            </span>
            <span className="min-w-11 flex-none text-right font-mono text-ink-2">{percent(stat.rate)}</span>
            {open && <KeyTip stat={stat} side="rowStart" />}
          </button>
        );
      })}
    </div>
  );
};
