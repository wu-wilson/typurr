import React, { useMemo, useRef } from 'react';

import { FriendName } from './FriendName';
import { ChartGrid } from '../common/ChartPlot';
import { speedLine } from '../common/chartShape';
import { chartGeometry } from '../Results/chart';

import { useElementWidth } from '../../hooks/useElementWidth';

import type { Side } from '../../types/challenge';

const THEIR_DASHES = '4 3';

function range(speeds: readonly number[]): string {
  return `${Math.min(...speeds)} to ${Math.max(...speeds)} wpm`;
}

interface OutcomeLegendProps {
  name: string | null;
  className: string;
}

export const OutcomeLegend: React.FC<OutcomeLegendProps> = ({ name, className }) => (
  <div aria-hidden="true" className={`flex justify-end gap-3.5 text-caption text-ink-3 ${className}`}>
    <span className="flex items-center gap-1.5">
      <i className="block h-0.5 w-3 rounded-px bg-acc" />
      You
    </span>
    <span className="flex items-center gap-1.5">
      <svg width="14" height="2" className="block flex-none stroke-ink-3">
        <path d="M0 1h14" strokeWidth="2" strokeDasharray={THEIR_DASHES} />
      </svg>
      <FriendName name={name} />
    </span>
  </div>
);

interface OutcomeChartProps {
  you: Side;
  them: Side;
  phone: boolean;
}

export const OutcomeChart: React.FC<OutcomeChartProps> = ({ you, them, phone }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const height = phone ? 110 : 112;
  const shape = useMemo(() => chartGeometry([you.speeds, them.speeds], width, height, phone), [you.speeds, them.speeds, width, height, phone]);
  const lastPoint = (speeds: readonly number[]): { cx: number; cy: number } => ({ cx: shape.xs[speeds.length - 1], cy: shape.y(speeds[speeds.length - 1]) });

  return (
    <div ref={boxRef} className="mt-1.5 md:mt-3" style={{ height }}>
      <ChartGrid shape={shape} label={`Speed each second, yours ${range(you.speeds)} and theirs ${range(them.speeds)}`}>
        <path d={speedLine(shape, them.speeds)} fill="none" className="stroke-ink-3" strokeWidth="1.5" strokeDasharray={THEIR_DASHES} strokeLinejoin="round" />
        <circle {...lastPoint(them.speeds)} r="2.5" className="fill-ink-3" />
        <path d={speedLine(shape, you.speeds)} fill="none" className="stroke-acc" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle {...lastPoint(you.speeds)} r="3" className="fill-acc" />
      </ChartGrid>
    </div>
  );
};
