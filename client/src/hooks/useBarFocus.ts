import { useCallback, useLayoutEffect, useRef } from 'react';

import { isFocusLost } from '../lib/focus';

import type { RefCallback } from 'react';

/** What a bar's control is for, alike across layouts: a link's address, and its spoken name or its words. */
interface Place {
  href: string | null;
  name: string;
}

/**
 * Reads what a bar's control is for.
 * @param control - A link or button in a bar
 * @returns Its address and its name
 */
function placeOf(control: Element): Place {
  return { href: control.getAttribute('href'), name: control.getAttribute('aria-label') ?? control.textContent ?? '' };
}

/**
 * Keeps focus in the shell's bars as a layout switch swaps the top bar and the tab bar for the other layout's.
 * @param phone - Whether the layout is a phone's
 * @returns A ref for each bar a switch swaps
 */
export function useBarFocus(phone: boolean): RefCallback<HTMLElement> {
  const bars = useRef(new Set<HTMLElement>());
  // What the control that held focus in a bar that just went was for.
  const held = useRef<Place | null>(null);
  const lastPhone = useRef(phone);

  // After every commit, so a place noted by a bar that went for any other reason never waits for the next switch.
  useLayoutEffect(() => {
    const place = held.current;
    held.current = null;
    if (lastPhone.current === phone) return;
    lastPhone.current = phone;
    if (place === null || !isFocusLost()) return;
    const controls = [...bars.current].flatMap((bar) => [...bar.querySelectorAll<HTMLElement>('a[href], button')]);
    const same = (control: HTMLElement): boolean => {
      const { href, name } = placeOf(control);
      return href === place.href && name === place.name;
    };
    // Only while focus has fallen to the page: the same control first, then a link to the same address, like Type's tab
    // for the wordmark on a phone page without one, then the account button or the top bar's first control.
    const target =
      controls.find((control) => place.name !== '' && same(control)) ??
      controls.find((control) => place.href !== null && control.getAttribute('href') === place.href) ??
      controls.find((control) => control.matches('[data-account]')) ??
      controls[0];
    target?.focus();
  });

  // A ref's cleanup runs while its bar is still on the page, so it can tell whether focus is in it.
  return useCallback((bar: HTMLElement | null) => {
    if (!bar) return;
    bars.current.add(bar);
    return () => {
      bars.current.delete(bar);
      const active = document.activeElement;
      if (active && bar.contains(active)) held.current = placeOf(active);
    };
  }, []);
}
