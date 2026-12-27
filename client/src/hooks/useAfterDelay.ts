import { useEffect, useState } from 'react';

export function useAfterDelay(active: boolean, delayMs: number): boolean {
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    if (!active) {
      setPassed(false);
      return;
    }
    const timer = window.setTimeout(() => setPassed(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);

  return active && passed;
}
