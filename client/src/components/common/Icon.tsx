import React from 'react';

/** The line icons, drawn on a 16 grid with round ends. Only icon-only controls, fields, chevrons, ticks and the tabs use them. */
const PATHS = {
  type: 'M2.5 4h11a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM4.5 6.5h.01M7 6.5h.01M9 6.5h.01M11.5 6.5h.01M5.5 9.5h5',
  cafe: 'M3 6h8v3.5A3.5 3.5 0 0 1 7.5 13h-1A3.5 3.5 0 0 1 3 9.5V6ZM11 7h.75a1.75 1.75 0 0 1 0 3.5H10.8M5.5 2.5v1.5M8.5 2.5v1.5',
  shop: 'M2.5 5L8 2.5 13.5 5v6L8 13.5 2.5 11V5ZM2.5 5L8 7.5 13.5 5M8 7.5v6',
  stats: 'M3.5 13V9M8 13V3.5M12.5 13V6.5',
  restart: 'M13 8a5 5 0 1 1-1.5-3.55M13 2.5v3h-3',
  search: 'M11.25 7a4.25 4.25 0 1 1-8.5 0a4.25 4.25 0 1 1 8.5 0M10.25 10.25l3.25 3.25',
  check: 'M3.5 8.5l3 3 6-7',
  close: 'M4 4l8 8M12 4l-8 8',
  back: 'M10 3.5L5.5 8l4.5 4.5',
  down: 'M4.5 6.5L8 10l3.5-3.5',
} as const;

/** One of the line icons. */
export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  /** Its size in px: 16 in icon buttons, 13 or 14 beside small text, 11 for a checkbox's tick, 20 in the tab bar. */
  size?: number;
  /** The stroke on the 16 grid, 2 for a checkbox's tick. */
  stroke?: number;
  className?: string;
}

/**
 * A line icon in the current text color, hidden from screen readers since its control or line names it.
 * @param props - The icon, its size, its stroke and classes
 * @returns The icon
 */
export const Icon: React.FC<IconProps> = ({ name, size = 16, stroke = 1.5, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={`block flex-none ${className}`}
  >
    <path d={PATHS[name]} />
  </svg>
);
