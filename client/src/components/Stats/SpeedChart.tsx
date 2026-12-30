import React, { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { chartGeometry, trend } from './chart';
import { ChartPlot } from '../common/ChartPlot';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import type { ChartPoint } from '../common/chartShape';

interface SpeedChartProps {
  points: ChartPoint[];
  span: string;
}

export const SpeedChart: React.FC<SpeedChartProps> = ({ points, span }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const maxSteps = useBreakpoint() === 'phone' ? 3 : 6;

  useLayoutEffect(() => {
    if (!boxRef.current) return;
    const observer = new ResizeObserver(([entry]) => flushSync(() => setSize(entry.contentRect)));
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="contain-size">
      <ChartPlot shape={chartGeometry(points, width, height, maxSteps)} label={`Speed ${trend(points)} ${span}`} />
    </div>
  );
};
