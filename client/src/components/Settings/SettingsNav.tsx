import React from 'react';

import { useReducedMotion } from '../../hooks/useMotion';
import { useScrollSpy } from '../../hooks/useScrollSpy';

/** The three sections, with their anchors. */
const SECTIONS = [
  { id: 'settings-test', label: 'Test' },
  { id: 'settings-look', label: 'Look and sound' },
  { id: 'settings-data', label: 'Data' },
] as const;

const IDS = SECTIONS.map((section) => section.id);

/**
 * Desktop's side list of Settings' sections, pinned 24px under the header, marking the one being read on the wash.
 * @returns The side list, whose links scroll to a section and move focus there, so the page also reads as one long list
 */
export const SettingsNav: React.FC = () => {
  const { current, pick } = useScrollSpy(IDS);
  const still = useReducedMotion();

  const handleClick = (event: React.MouseEvent, id: string): void => {
    event.preventDefault();
    pick(id);
    const section = document.getElementById(id);
    section?.scrollIntoView({ behavior: still ? 'instant' : 'smooth', block: 'start' });
    // Focus follows, so the next Tab lands in the section just shown.
    section?.focus({ preventScroll: true });
  };

  return (
    <nav aria-label="Settings sections" className="sticky top-[calc(var(--header-h)+25px+env(safe-area-inset-top))] flex flex-col gap-0.5">
      {SECTIONS.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={current === id ? 'true' : undefined}
          onClick={(event) => handleClick(event, id)}
          className={`flex min-h-8 items-center rounded-sm px-2.5 text-ui pointer-coarse:min-h-11 ${current === id ? 'bg-wash font-medium text-ink' : 'text-ink-3 hover:text-ink'}`}
        >
          {label}
        </a>
      ))}
    </nav>
  );
};
