import React, { useMemo } from 'react';

import { Card } from '../common/Card';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { KibbleIcon } from '../common/Kibble';
import { MysteryBox } from '../common/MysteryBox';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePlayer } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';
import { SEATS } from '../../constants/economy';

import type { OwnedCat } from '../../types/cat';

/** Each half's padding: one card's on a phone, where the halves stack with no rule, and side by side from desktop up. */
const HALVES = {
  left: 'px-[18px] pt-[18px] md:px-[30px] md:pb-6 md:pt-[26px]',
  right: 'px-[18px] pb-4 md:border-l md:border-line-soft md:px-[30px] md:pb-6 md:pt-[26px]',
};

/**
 * The three cats that stand on the card once every cat is unlocked, the worn cat in the middle.
 * @param worn - The cat worn
 * @param cats - The cats met, of which the first two others out by seat flank it, or any others when fewer are out
 * @returns Up to three cat ids, left to right
 */
function trio(worn: string | null, cats: OwnedCat[]): string[] {
  const others = cats
    .filter((cat) => cat.id !== worn)
    .sort((a, b) => (a.out ?? SEATS + 1) - (b.out ?? SEATS + 1))
    .map((cat) => cat.id);
  const [first, second] = others;
  return [first, worn, second].filter((id): id is string => Boolean(id));
}

interface ShopPerchProps {
  /** Every cat is met, so three cats stand there instead of the box and the worn cat. */
  allMet: boolean;
}

/**
 * What stands on the shop card's top edge at 3x (2x under 360px): the box for sale and the worn cat, or three cats.
 * @param props - Whether every cat is unlocked
 * @returns The perch
 */
const ShopPerch: React.FC<ShopPerchProps> = ({ allMet }) => {
  const phone = useBreakpoint() === 'phone';
  const scale = useMediaQuery('(max-width: 359px)') ? 2 : 3;
  const worn = usePlayer((state) => state.worn);
  const cats = usePlayer((state) => state.cats);
  const group = useMemo(() => (allMet ? trio(worn, cats) : []), [allMet, worn, cats]);
  const name = (id: string): string => CAST_BY_ID.get(id)?.name ?? id;
  let gap = 14;
  if (phone) gap = allMet ? 8 : 20;

  return (
    <CatPerch align={phone ? 'center' : 'start'} inset={30} gap={gap}>
      {allMet ? (
        group.map((id) => <CatSprite key={id} id={id} scale={scale} label={`${name(id)}, sitting`} />)
      ) : (
        <>
          <MysteryBox scale={scale} label="A locked cat, peeking out of a box" />
          {worn && <CatSprite id={worn} scale={scale} label={`${name(worn)}, watching the box`} />}
        </>
      )}
    </CatPerch>
  );
};

interface PriceProps {
  /** Kibble, as a price or a balance. */
  kibble: number;
}

/**
 * Kibble in the price style: the glyph, the figure in light Chivo Mono, then the unit.
 * @param props - The kibble
 * @returns The price
 */
export const Price: React.FC<PriceProps> = ({ kibble }) => {
  const phone = useBreakpoint() === 'phone';

  return (
    <p className="mt-2.5 flex items-center gap-2">
      <KibbleIcon size={phone ? 20 : 22} />
      <span className="font-mono text-price max-md:text-[32px]">{kibble}</span>
      <span className="self-end pb-1 text-small text-ink-3">kibble</span>
    </p>
  );
};

interface HeldProps {
  /** The line as it will read once the shop loads, kept unseen so its place is that tall at every width. */
  line: React.ReactNode;
  /** What shows in its place meanwhile, like a quiet bar. */
  children: React.ReactNode;
}

/**
 * A line's place, held unseen while the shop loads with something else over it, so the card never changes height.
 * @param props - The line, and what shows over it
 * @returns The held place
 */
export const Held: React.FC<HeldProps> = ({ line, children }) => (
  <div className="relative">
    <div className="invisible">{line}</div>
    <div className="absolute inset-x-0 top-0">{children}</div>
  </div>
);

interface ShopCardProps {
  /** Every cat is met, so three cats stand on the card instead of the box and the worn cat. */
  allMet: boolean;
  /** What's for sale, or that every cat is met. */
  left: React.ReactNode;
  /** The odds or what's saved up, or null for none, as when the shop didn't load. */
  right: React.ReactNode;
}

/**
 * The shop's one card across the column, with what stands on its top edge, and two halves side by side or stacked.
 * @param props - Whether every cat is unlocked, and the halves
 * @returns The card
 */
export const ShopCard: React.FC<ShopCardProps> = ({ allMet, left, right }) => (
  <Card className="grid md:grid-cols-2">
    <ShopPerch allMet={allMet} />
    <div className={HALVES.left}>{left}</div>
    {/* With no right half, a phone keeps its padding under the left, and from desktop up the left stands alone. */}
    <div className={right === null ? 'pb-4 md:hidden' : HALVES.right}>{right}</div>
  </Card>
);
