import { useCallback, useLayoutEffect, useRef } from 'react';

import { isFocusLost } from '../lib/focus';

import type { RefCallback } from 'react';

interface Place {
  href: string | null;
  name: string;
}

function placeOf(control: Element): Place {
  return { href: control.getAttribute('href'), name: control.getAttribute('aria-label') ?? control.textContent };
}

let lostThisCommit: Place | null = null;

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
    const isSameControl = (control: HTMLElement): boolean => {
      const { href, name } = placeOf(control);
      return name !== '' && href === lost.href && name === lost.name;
    };
    const leadsToSamePage = (control: HTMLElement): boolean => lost.href !== null && control.getAttribute('href') === lost.href;
    const isAccountButton = (control: HTMLElement): boolean => control.matches('[data-account]');
    const target = controls.find(isSameControl) ?? controls.find(leadsToSamePage) ?? controls.find(isAccountButton) ?? controls[0];
    target?.focus({ preventScroll: true });
  });

  return useCallback((bar: HTMLElement | null) => {
    if (!bar) return;
    bars.current.add(bar);
    return () => {
      bars.current.delete(bar);
      const active = document.activeElement;
      const inAccountSheet = Boolean(active?.closest('[role="dialog"]'));
      const control = inAccountSheet ? bar.querySelector('[data-account][aria-expanded="true"]') : active;
      if (control && bar.contains(control)) lostThisCommit = placeOf(control);
    };
  }, []);
}
