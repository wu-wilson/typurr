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

// Both outlive a page's frame, so a switch that draws the page anew, as a cat's page does, hands them on to the new one.
/** What the control that held focus in a bar that just went was for. */
let held: Place | null = null;

/** The layout the bars were last drawn in, null before the first. */
let lastPhone: boolean | null = null;

/**
 * Keeps focus in the shell's bars as a layout switch swaps the top bar and the tab bar for the other layout's.
 * @param phone - Whether the layout is a phone's
 * @returns A ref for each bar a switch swaps
 */
export function useBarFocus(phone: boolean): RefCallback<HTMLElement> {
  const bars = useRef(new Set<HTMLElement>());

  // After every commit, so a place noted by a bar that went for any other reason never waits for the next switch.
  useLayoutEffect(() => {
    const place = held;
    held = null;
    const switched = lastPhone !== null && lastPhone !== phone;
    lastPhone = phone;
    if (!switched || place === null || !isFocusLost()) return;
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
    // The bars are always on screen, so the page stays where it's scrolled.
    target?.focus({ preventScroll: true });
  });

  // A ref's cleanup runs while its bar is still on the page, so it can tell whether focus is in it. Focus in the sheet
  // a phone's account button opened, which portals out of the bar, counts as on that button.
  return useCallback((bar: HTMLElement | null) => {
    if (!bar) return;
    bars.current.add(bar);
    return () => {
      bars.current.delete(bar);
      const active = document.activeElement;
      const control = active?.closest('[role="dialog"]') ? bar.querySelector('[data-account][aria-expanded="true"]') : active;
      if (control && bar.contains(control)) held = placeOf(control);
    };
  }, []);
}
