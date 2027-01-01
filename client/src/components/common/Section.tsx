import React from 'react';

interface SectionProps {
  ref?: React.Ref<HTMLElement>;
  id: string;
  title: string;
  children: React.ReactNode;
}

export const Section: React.FC<SectionProps> = ({ ref, id, title, children }) => (
  <section ref={ref} id={id} aria-labelledby={`${id}-title`} tabIndex={-1} className="mb-7 last:mb-0 focus:no-ring">
    <h2 id={`${id}-title`} className="mb-1 text-eyebrow uppercase text-ink-3">
      {title}
    </h2>
    {children}
  </section>
);
