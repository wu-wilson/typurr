import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Button } from '../common/Button';
import { CatStand } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';
import { TickBox } from '../common/Checkbox';
import { RarityLine } from '../common/RarityStars';
import { Swatches } from '../common/Swatches';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useOnboarding } from '../../hooks/useOnboarding';
import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { startersOf } from '../../lib/account';
import { focusMain } from '../../lib/focus';

import { CAST_BY_ID, catName } from '../../constants/cats';

interface PickCardProps {
  id: string;
  checked: boolean;
  onChoose: (id: string) => void;
}

const PickCard: React.FC<PickCardProps> = ({ id, checked, onChoose }) => {
  const phone = useBreakpoint() === 'phone';
  const scale = usePerchScale();
  const info = CAST_BY_ID.get(id);
  if (!info) return null;

  return (
    <label
      className={`relative flex cursor-pointer items-center gap-4 rounded border bg-surface px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-acc md:flex-col md:gap-2 md:pb-4 md:pt-5 md:text-center ${checked ? 'border-transparent shadow-[0_0_0_2px_var(--acc),var(--sh-card)]' : 'border-line shadow-card'}`}
    >
      <input type="radio" name="starter" value={id} checked={checked} onChange={() => onChoose(id)} className="sr-only" />
      {checked && <TickBox checked className="absolute right-3.5 top-3.5" />}
      <CatStand width={phone ? 72 : 120}>
        <CatSprite id={id} scale={scale} />
      </CatStand>
      <span className="flex min-w-0 flex-col gap-1 md:items-center md:gap-2">
        <span className="text-section wrap-anywhere md:mt-1">{info.name}</span>
        <RarityLine rarity={info.rarity} className="md:justify-center">
          {info.coat}
        </RarityLine>
        <Swatches cat={id} />
      </span>
    </label>
  );
};

export const PickCat: React.FC = () => {
  const cats = usePlayer((state) => state.cats);
  const worn = usePlayer((state) => state.worn);
  const wear = usePlayer((state) => state.wear);
  const setPreviewCat = useUi((state) => state.setPreviewCat);
  const finish = useOnboarding((state) => state.finish);
  const groupRef = useRef<HTMLDivElement>(null);
  const starters = startersOf(cats);
  const [chosen, setChosen] = useState(() => (worn && starters.includes(worn) ? worn : starters[0]));
  const name = catName(chosen);

  useLayoutEffect(() => {
    setPreviewCat(chosen);
    return () => setPreviewCat(null);
  }, [chosen, setPreviewCat]);

  useEffect(() => {
    groupRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
  }, []);

  const handleStart = (): void => {
    focusMain();
    if (chosen !== worn) void wear(chosen);
    finish();
  };
  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Enter') handleStart();
  };

  return (
    <section aria-labelledby="pick-heading" className="flex flex-col py-4">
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
          <PickCard key={id} id={id} checked={id === chosen} onChoose={setChosen} />
        ))}
      </div>
      <Button size="lg" className="mt-6 md:self-start" onClick={handleStart}>
        Start typing with {name}
      </Button>
    </section>
  );
};
