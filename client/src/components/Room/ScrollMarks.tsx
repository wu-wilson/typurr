import React, { useLayoutEffect, useState } from 'react';

interface ScrollMarksProps {
  /** The element that scrolls sideways. */
  scroller: React.RefObject<HTMLElement | null>;
  /** Where it starts panned to, in screen pixels. */
  start: number;
}

/**
 * Pan marks under a room that pans sideways: one for each half screen it pans, plus one, with the one in view darker.
 * @param props - The scrolling element, and where it starts, which it's panned to as the marks come in
 * @returns The marks, decorative as the room is, or nothing when everything fits
 */
export const ScrollMarks: React.FC<ScrollMarksProps> = ({ scroller, start }) => {
  const [view, setView] = useState({ marks: 1, mark: 0 });

  // Before paint, so the first frame drawn has the room at its start, the right mark dark and the page under the marks in
  // its place.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollLeft = start;
    const update = (): void => {
      const travel = element.scrollWidth - element.clientWidth;
      const marks = travel > 1 ? Math.ceil((2 * travel) / element.clientWidth) + 1 : 1;
      // Safari's bounce pans past either end, which keeps that end's mark dark.
      const panned = Math.min(travel, Math.max(0, element.scrollLeft));
      const mark = travel > 1 ? Math.round((panned / travel) * (marks - 1)) : 0;
      // A pan within the same mark keeps the view, so scrolling draws the marks again only as the darker one moves.
      setView((now) => (now.marks === marks && now.mark === mark ? now : { marks, mark }));
    };
    update();
    // The room inside too, which takes its new width only once the page has laid it out for a resized window.
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    element.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [scroller, start]);

  if (view.marks < 2) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none mt-[9px] flex justify-center gap-1">
      {Array.from({ length: view.marks }, (_, index) => (
        <i key={index} className={`block h-[3px] w-3.5 rounded-2xs ${index === view.mark ? 'bg-ink-3' : 'bg-line-strong opacity-60'}`} />
      ))}
    </div>
  );
};
