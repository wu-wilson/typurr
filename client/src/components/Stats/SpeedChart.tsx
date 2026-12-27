import React, { useRef } from 'react';

import { chartGeometry, trend } from './chart';
import { ChartPlot } from '../Results/SpeedChart';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useElementWidth } from '../../hooks/useElementWidth';

import type { ChartPoint } from '../Results/chart';

const SIZE = { phone: { height: 120, maxNumbers: 3 }, desktop: { height: 236, maxNumbers: 6 } };

interface SpeedChartProps {
  points: ChartPoint[];
  span: string;
}

export const SpeedChart: React.FC<SpeedChartProps> = ({ points, span }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const { height, maxNumbers } = SIZE[useBreakpoint() === 'phone' ? 'phone' : 'desktop'];

  return (
    <div ref={boxRef} className="w-full contain-inline-size" style={{ height }}>
      <ChartPlot shape={chartGeometry(points, width, height, maxNumbers)} label={`Speed ${trend(points)} ${span}`} />
    </div>
  );
};
