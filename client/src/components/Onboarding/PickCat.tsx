import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { Button } from '../common/Button';
import { CatStand } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { TickBox } from '../common/Checkbox';
import { RarityStars } from '../common/RarityStars';
import { Swatches } from '../common/Swatches';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';
import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { focusMain } from '../../lib/focus';

import { CAST_BY_ID } from '../../constants/cats';

interface PickCardProps {
  id: string;
  checked: boolean;
  onChoose: (id: string) => void;
}

/**
 * One starter as a radio card, the whole card its target: its sprite on a hairline, the name, the coat and its colors.
 * @param props - The cat, whether it's chosen, which rings it in the accent and ticks its box, and what choosing does
 * @returns The card: from desktop up a third of the column with the cat at 3x on a 120px stand, and on a phone a row
 *   with the cat at 2x beside its lines
 */
const PickCard: React.FC<PickCardProps> = ({ id, checked, onChoose }) => {
  const phone = useBreakpoint() === 'phone';
  const scale = usePerchScale();
  const info = CAST_BY_ID.get(id);
  if (!info) return null;

  return (
    <label
      className={`relative flex cursor-pointer items-center gap-4 rounded border bg-surface px-4 py-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-acc md:flex-col md:gap-2 md:px-4 md:pb-4 md:pt-5 md:text-center ${checked ? 'border-transparent shadow-[shadow:0_0_0_2px_var(--acc),var(--sh-card)]' : 'border-line shadow-card'}`}
    >
      <input type="radio" name="starter" value={id} checked={checked} onChange={() => onChoose(id)} className="sr-only" />
      {checked && <TickBox checked className="absolute right-3.5 top-3.5" />}
      <CatStand width={phone ? 72 : 120}>
        <CatSprite id={id} scale={scale} />
      </CatStand>
      <span className="flex min-w-0 flex-col gap-1 md:items-center md:gap-2">
        <span className="text-section md:mt-1">{info.name}</span>
        <span className="flex flex-wrap items-center gap-x-5 text-small text-ink-3 md:justify-center">
          {info.coat}
          <RarityStars rarity={info.rarity} word />
        </span>
        <Swatches cat={id} />
      </span>
    </label>
  );
};

/**
 * The pick of who sits with you after the last starter box, the whole page wearing whichever is chosen.
 * @returns The title and its lead, the starters as cards, three unless every cat was met first, and a button naming the
 *   one chosen
 */
export const PickCat: React.FC = () => {
  const cats = usePlayer((state) => state.cats);
  const worn = usePlayer((state) => state.worn);
  const wear = usePlayer((state) => state.wear);
  const setPreviewCat = useUi((state) => state.setPreviewCat);
  const finish = useOnboarding((state) => state.finish);
  const groupRef = useRef<HTMLDivElement>(null);
  const starters = useMemo(
    () => cats.filter((cat) => cat.starterSlot !== null).sort((a, b) => (a.starterSlot ?? 0) - (b.starterSlot ?? 0)).map((cat) => cat.id),
    [cats],
  );
  // The cat worn starts chosen, or the first starter when a cat from the shop is worn, so Enter alone works.
  const [chosen, setChosen] = useState(() => (worn && starters.includes(worn) ? worn : (starters[0] ?? '')));
  const name = CAST_BY_ID.get(chosen)?.name ?? '';

  // The page wears the chosen cat's look from the first paint. Leaving for another page takes the preview with it, and
  // coming back starts again.
  useLayoutEffect(() => {
    if (chosen !== worn) useUi.getState().setPreviewCat(chosen);
    return () => useUi.getState().setPreviewCat(null);
  }, []);

  // Focus starts on the chosen cat, so the arrow keys move between cats and Enter starts, once the closing reveal has
  // let the page take focus again.
  useEffect(() => {
    groupRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
  }, []);

  const handleChoose = (id: string): void => {
    setChosen(id);
    setPreviewCat(id === worn ? null : id);
  };
  // The pick goes as it starts, so focus moves to the page first, and on to the words where there's a keyboard.
  const handleStart = (): void => {
    focusMain();
    if (chosen && chosen !== worn) void wear(chosen);
    finish();
  };
  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Enter') handleStart();
  };

  return (
    // The test screen centers it over the space it keeps free below, and its own margins keep it centered while a radio's
    // focus reads to a phone's test screen as its keyboard being up. The even padding holds it off the header in a short
    // window without moving it off center.
    <section aria-labelledby="pick-heading" className="my-auto flex flex-col py-4">
      <h2 id="pick-heading" className="text-title max-md:text-headline">
        Who sits with you?
      </h2>
      <p className="mt-1.5 text-body text-ink-2">You can change cats anytime in the cafe.</p>
      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby="pick-heading"
        onKeyDown={handleKeyDown}
        className="mt-6 grid gap-3 md:grid-cols-3 md:gap-5"
      >
        {starters.map((id) => (
          <PickCard key={id} id={id} checked={id === chosen} onChoose={handleChoose} />
        ))}
      </div>
      <Button size="lg" className="mt-6 md:self-start" onClick={handleStart}>
        Start typing with {name}
      </Button>
    </section>
  );
};
