import { useEffect, useEffectEvent } from 'react';

export function usePressOutside(onPressOutside: () => void, isInside: (target: Element) => boolean | undefined, active = true): void {
  const handlePointerDown = useEffectEvent((event: PointerEvent): void => {
    if (!(event.target instanceof Element && isInside(event.target))) onPressOutside();
  });

  useEffect(() => {
    if (!active) return;
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [active]);
}
