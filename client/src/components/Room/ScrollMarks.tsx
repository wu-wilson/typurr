import React, { useLayoutEffect, useState } from 'react';

interface ScrollMarksProps {
  scroller: React.RefObject<HTMLElement | null>;
  start: number;
}

export const ScrollMarks: React.FC<ScrollMarksProps> = ({ scroller, start }) => {
  const [view, setView] = useState({ marks: 1, mark: 0 });

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollLeft = start;
    const update = (): void => {
      const travel = element.scrollWidth - element.clientWidth;
      const marks = travel > 1 ? Math.ceil((2 * travel) / element.clientWidth) + 1 : 1;
      const panned = Math.min(travel, Math.max(0, element.scrollLeft));
      const mark = travel > 1 ? Math.round((panned / travel) * (marks - 1)) : 0;
      setView((now) => (now.marks === marks && now.mark === mark ? now : { marks, mark }));
    };
    update();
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
