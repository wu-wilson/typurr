import React, { useEffect, useState } from 'react';

import { COUNT_MS } from '../../constants/animations';

interface CountUpProps {
  from: number;
  to: number;
  delayMs?: number;
}

export const CountUp: React.FC<CountUpProps> = ({ from, to, delayMs = 0 }) => {
  const [value, setValue] = useState(from);

  useEffect(() => {
    let frame = 0;
    const start = performance.now() + delayMs;
    const step = (now: number): void => {
      const progress = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      setValue(Math.round(from + (to - from) * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delayMs]);

  return <>{value}</>;
};
