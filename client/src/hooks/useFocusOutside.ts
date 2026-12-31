import { useEffect, useEffectEvent } from 'react';

export function useFocusOutside(onFocusOutside: () => void, isInside: (target: Element) => boolean | undefined): void {
  const handleFocusIn = useEffectEvent((event: FocusEvent): void => {
    if (event.target instanceof Element && !isInside(event.target)) onFocusOutside();
  });

  useEffect(() => {
    document.addEventListener('focusin', handleFocusIn);
    return () => document.removeEventListener('focusin', handleFocusIn);
  }, []);
}
