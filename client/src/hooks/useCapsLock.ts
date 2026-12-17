import { useEffect, useState } from 'react';

/**
 * Whether caps lock is on, read from every key event, Caps Lock's own included, so it shows before a test starts.
 * @returns True while caps lock is on, false until a key says so
 */
export function useCapsLock(): boolean {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      // Some synthetic key events carry no modifier state at all.
      if (typeof event.getModifierState === 'function') setOn(event.getModifierState('CapsLock'));
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('keyup', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('keyup', handleKey);
    };
  }, []);

  return on;
}
