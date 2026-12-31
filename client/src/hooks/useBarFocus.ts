import { useCallback, useLayoutEffect, useRef } from 'react';

import { isFocusLost } from '../lib/focus';

import type { RefCallback } from 'react';

interface BarPlace {
  href: string | null;
  name: string;
}

function placeOf(control: Element): BarPlace {
  return { href: control.getAttribute('href'), name: control.getAttribute('aria-label') ?? control.textContent };
}

let lostThisCommit: BarPlace | null = null;

let lastPhone: boolean | null = null;

export function useBarFocus(phone: boolean): RefCallback<HTMLElement> {
  const bars = useRef(new Set<HTMLElement>());

  useLayoutEffect(() => {
    const lost = lostThisCommit;
    lostThisCommit = null;
    const switched = lastPhone !== null && lastPhone !== phone;
    lastPhone = phone;
    if (!switched || lost === null || !isFocusLost()) return;
    const controls = [...bars.current].flatMap((bar) => [...bar.querySelectorAll<HTMLElement>('a[href], button')]);
    const same = (control: HTMLElement): boolean => {
      const { href, name } = placeOf(control);
      return href === lost.href && name === lost.name;
    };
    const target =
      controls.find((control) => lost.name !== '' && same(control)) ??
      controls.find((control) => lost.href !== null && control.getAttribute('href') === lost.href) ??
      controls.find((control) => control.matches('[data-account]')) ??
      controls[0];
    target?.focus({ preventScroll: true });
  });

  return useCallback((bar: HTMLElement | null) => {
    if (!bar) return;
    bars.current.add(bar);
    return () => {
      bars.current.delete(bar);
      const active = document.activeElement;
      const control = active?.closest('[role="dialog"]') ? bar.querySelector('[data-account][aria-expanded="true"]') : active;
      if (control && bar.contains(control)) lostThisCommit = placeOf(control);
    };
  }, []);
}
