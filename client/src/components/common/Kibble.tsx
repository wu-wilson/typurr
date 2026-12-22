import React from 'react';

import { BOX_COST } from '../../constants/economy';

/** The outline a round piece and a ring share. */
const CIRCLE = 'M-5.9 0a5.9 5.9 0 1 1 11.8 0a5.9 5.9 0 1 1-11.8 0Z';

/** The shapes kibble comes in, each drawn around its own middle: its outline, its shine and its dents. */
const SHAPES = {
  round: {
    outline: CIRCLE,
    shine: 'M-3.6-1.3A3.9 3.9 0 0 1-.6-3.8',
    dents: 'M1.9-1h.01M.2 2.2h.01M3 2.4h.01',
  },
  ring: {
    outline: CIRCLE,
    shine: 'M-3.9-1.5A4.2 4.2 0 0 1-1.2-4',
    dents: 'M3.5 1.7h.01M-2.6 3h.01',
  },
  triangle: {
    outline: 'M-1.3-5.6c.6-1 2-1 2.6 0l5 8.7c.6 1-.1 2.3-1.3 2.3h-10c-1.2 0-1.9-1.3-1.3-2.3Z',
    shine: 'M-2.9.4-.9-3',
    dents: 'M.5.2h.01M-2 2.7h.01M2.8 2.7h.01',
  },
  pillow: {
    outline: 'M-4.9-3.4c0-1 .8-1.8 1.8-1.7 2 .3 4.2.3 6.2 0 1-.1 1.8.7 1.8 1.7-.3 2.2-.3 4.6 0 6.8 0 1-.8 1.8-1.8 1.7-2-.3-4.2-.3-6.2 0-1 .1-1.8-.7-1.8-1.7.3-2.2.3-4.6 0-6.8Z',
    shine: 'M-2.9-3c1.2.2 2.4.2 3.6.1',
    dents: 'M-1.8 1.2h.01M1.7.2h.01M.6 2.9h.01',
  },
  bean: {
    outline: 'M-7 .6C-7.4-2.3-4.7-4.3-1.3-4.4c3.7-.1 7.7 1.5 8.2 4.5.4 2.7-1.8 4.3-4 3.8-1.9-.4-3-.9-4.7-.4-2.3.7-4.9.1-5.2-2.9Z',
    shine: 'M-4.7-1.3C-3.7-2.3-2.3-2.7-.6-2.7',
    dents: 'M-2.9 1.2h.01M1.3.3h.01M4.1 1.3h.01',
  },
  clover: {
    outline: 'M0-3.9A3.2 3.2 0 1 1 3.9 0 3.2 3.2 0 1 1 0 3.9 3.2 3.2 0 1 1-3.9 0 3.2 3.2 0 1 1 0-3.9Z',
    shine: 'M-4.7-3.1A1.9 1.9 0 0 1-3-4.7',
    dents: 'M0 0h.01',
  },
} as const;

interface PieceProps {
  shape: keyof typeof SHAPES;
  /** Where it sits, as an SVG transform. */
  at: string;
  /** Its fill, one of kibble's three browns. */
  tone: 'fill-kibble' | 'fill-kibble-light' | 'fill-kibble-dark';
  /** Drawn to read small, with a heavier edge and no dents. */
  bold?: boolean;
}

/**
 * One piece of kibble.
 * @param props - Its shape, its place, its brown and whether it's drawn to read small
 * @returns The piece, for a bowl's heap
 */
const Piece: React.FC<PieceProps> = ({ shape, at, tone, bold = false }) => {
  const { outline, shine, dents } = SHAPES[shape];

  return (
    <g transform={at}>
      <path d={outline} className={`stroke-kibble-edge ${tone}`} strokeWidth={bold ? 2.2 : 1.35} />
      {shape === 'ring' && <circle r="1.9" className="fill-kibble-edge" />}
      <path d={shine} className="stroke-kibble-shine" strokeWidth="1.5" />
      {!bold && <path d={dents} className="stroke-kibble-dark" strokeWidth="1.7" />}
    </g>
  );
};

/** The paw on the bowl, its pad and four toes. */
const PAW =
  'M0 .2c2.3 0 4.7 2 4.7 4.1C4.7 6 3.3 6.6 2 6.3 1.2 6.1.7 5.9 0 5.9s-1.2.2-2 .4C-3.3 6.6-4.7 6-4.7 4.3-4.7 2.2-2.3.2 0 .2Z' +
  'M-6.51-2.03a1.55 2-24 1 1 1.63 3.65a1.55 2-24 1 1-1.63-3.65ZM-2.48-5.18a1.55 2-8 1 1 .56 3.96a1.55 2-8 1 1-.56-3.96Z' +
  'M2.48-5.18a1.55 2 8 1 1-.56 3.96a1.55 2 8 1 1 .56-3.96ZM6.51-2.03a1.55 2 24 1 1-1.63 3.65a1.55 2 24 1 1 1.63-3.65Z';

interface KibbleIconProps {
  /** Its size in px: 18 in kibble lines and on a phone's bar, 20 in the desktop header, 24 or 26 beside a price. */
  size?: number;
}

/**
 * The kibble glyph: a white bowl of brown kibble, outlined in the current text color, its paw in the worn cat's accent.
 * @param props - Its size
 * @returns The glyph, decorative since the line or link it's in reads whole without it
 */
export const KibbleIcon: React.FC<KibbleIconProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 1.2 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block flex-none">
    <Piece bold shape="round" at="translate(6.5 9) scale(.53)" tone="fill-kibble-dark" />
    <Piece bold shape="triangle" at="translate(17.5 9) rotate(12) scale(.53)" tone="fill-kibble-light" />
    <Piece bold shape="ring" at="translate(12 8) scale(.6)" tone="fill-kibble" />
    <path
      d="M2.2 11.5h19.6l-1.5 7.2c-.4 1.7-1.8 2.9-3.5 2.9H7.2c-1.7 0-3.1-1.2-3.5-2.9Z"
      className="fill-white"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path d={PAW} className="fill-acc" transform="translate(12 16) scale(.4)" />
  </svg>
);

/** The detailed bowl's heap, from back to front. */
const HEAP: PieceProps[] = [
  { shape: 'round', at: 'translate(22 23.5) scale(.94)', tone: 'fill-kibble-dark' },
  { shape: 'triangle', at: 'translate(43 23.5) rotate(12) scale(.96)', tone: 'fill-kibble-dark' },
  { shape: 'ring', at: 'translate(32.5 21) scale(.98)', tone: 'fill-kibble' },
  { shape: 'pillow', at: 'translate(14.5 28) rotate(-14) scale(.8)', tone: 'fill-kibble' },
  { shape: 'clover', at: 'translate(51 28.5) rotate(10) scale(.78)', tone: 'fill-kibble-light' },
  { shape: 'bean', at: 'translate(14 32.5) rotate(10) scale(.66)', tone: 'fill-kibble-dark' },
  { shape: 'triangle', at: 'translate(22.5 30) rotate(-16) scale(.92)', tone: 'fill-kibble-light' },
  { shape: 'round', at: 'translate(50.5 33) rotate(60) scale(.7)', tone: 'fill-kibble' },
  { shape: 'ring', at: 'translate(42.5 30.5) scale(.92)', tone: 'fill-kibble-dark' },
  { shape: 'bean', at: 'translate(32 30) rotate(-6) scale(.92)', tone: 'fill-kibble' },
];

/**
 * The kibble glyph drawn in full for a gift's tile, at 68px: the same bowl with ten pieces heaped in it.
 * @returns The bowl, decorative like the glyph
 */
export const KibbleBowl: React.FC = () => (
  <svg width="68" height="68" viewBox="3 7.5 58 58" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block flex-none">
    <ellipse cx="32" cy="58" rx="21" ry="2.4" fill="currentColor" opacity=".1" />
    <ellipse cx="32" cy="31" rx="25.5" ry="8" className="fill-kibble-deep" stroke="currentColor" strokeWidth="2.2" />
    {HEAP.map((piece) => (
      <Piece key={piece.at} {...piece} />
    ))}
    <path
      d="M6.5 31C6.5 35.5 18 39 32 39s25.5-3.5 25.5-8l-3.9 18.7c-.8 3.9-4.2 6.7-8.2 6.7H18.6c-4 0-7.4-2.8-8.2-6.7Z"
      className="fill-white"
      stroke="currentColor"
      strokeWidth="2.2"
    />
    {/* The bowl's shaded side. */}
    <path d="M57.5 31c0 2.2-2.8 4.2-7.3 5.7l-3 13.7c-.7 3.1-3 5.3-6 6h4.2c4 0 7.4-2.8 8.2-6.7Z" fill="currentColor" opacity=".1" />
    <path d={PAW} className="fill-acc" transform="translate(32 47.5) scale(.78)" />
  </svg>
);

interface KibbleBarProps {
  /** Kibble so far. */
  value: number;
}

/**
 * The meter toward the next box: 96 by 4 on the tint, filled in the accent.
 * @param props - The kibble so far
 * @returns The meter, decorative since the line beside it says how much more
 */
export const KibbleBar: React.FC<KibbleBarProps> = ({ value }) => (
  <span aria-hidden="true" className="block h-1 w-24 flex-none overflow-hidden rounded-2xs bg-tint">
    <b className="block h-full rounded-2xs bg-acc" style={{ width: `${Math.min(100, (value / BOX_COST) * 100)}%` }} />
  </span>
);
