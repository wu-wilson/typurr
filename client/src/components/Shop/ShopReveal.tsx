import React, { useEffect, useRef, useState } from 'react';

import { Button } from '../common/Button';
import { ChangeLine } from '../Notices/ChangeLine';
import { Reveal } from '../Reveal/Reveal';

import { useChangeLine } from '../../hooks/useChangeLine';
import { useIntoView } from '../../hooks/useIntoView';
import { useLookWipe } from '../../hooks/useLookWipe';
import { useWear } from '../../hooks/useWear';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { catName } from '../../constants/cats';

import type { ScreenPoint } from '../../lib/geometry';

interface ShopRevealProps {
  /** The cat in the box, or null while it's still opening. */
  cat: string | null;
  /** Closes the reveal once a look is chosen. */
  onClose: () => void;
}

/**
 * A shop box's reveal, where the whole page tries on the new cat's look until you choose Wear this look or Keep.
 * @param props - The cat, and what closes the reveal once a wear saves, or Keep or Esc keeps the current look
 * @returns The reveal, with a line under the buttons if a wear didn't save, the new look still on
 */
export const ShopReveal: React.FC<ShopRevealProps> = ({ cat, onClose }) => {
  // The worn cat names Keep, even while a wear on its way already shows the new one worn. The box's answer can bring
  // another, put on in another tab.
  const current = usePlayer((state) => state.worn);
  const [worn, setWorn] = useState(current);
  if (current && current !== worn && current !== cat) setWorn(current);
  const setPreviewCat = useUi((state) => state.setPreviewCat);
  const wipe = useLookWipe();
  const wear = useWear();
  const { failed, send } = useChangeLine(undefined, (state) => state.worn ?? '');
  // While a wear is on its way the choices wait, so Keep can't close the reveal on a look that's about to be worn.
  const [sending, setSending] = useState(false);
  const refused = cat !== null && failed === cat;
  // The line sits under the buttons, at the foot of a card a short window already scrolls, so it comes into view.
  const noteRef = useIntoView(refused);
  const name = cat ? catName(cat) : '';
  const wornName = worn ? catName(worn) : '';

  // A reveal that closes some other way, like Back, takes its preview with it, even one whose wipe has yet to start.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      useUi.getState().setPreviewCat(null);
    };
  }, []);

  const handleOut = (origin: ScreenPoint | null): void =>
    wipe(() => {
      if (open.current) setPreviewCat(cat);
    }, origin);
  const handleWear = (): void => {
    if (!cat) return;
    setSending(true);
    void send(cat, () => wear(cat)).then((saved) => {
      setSending(false);
      if (saved) onClose();
    });
  };
  const handleKeep = (): void => {
    if (sending) return;
    setPreviewCat(null);
    onClose();
  };

  return (
    <Reveal
      cat={cat}
      line={`Trying on ${name}'s look.`}
      actions={
        <>
          {/* Both rest through aria-disabled, so focus stays on the one pressed and is there to press again. */}
          <Button size="lg" aria-disabled={sending} onClick={sending ? undefined : handleWear}>
            {sending ? 'Saving' : 'Wear this look'}
          </Button>
          <Button size="lg" variant="secondary" aria-disabled={sending} onClick={handleKeep}>
            Keep {wornName}'s look
          </Button>
        </>
      }
      note={
        <div ref={noteRef}>
          <ChangeLine failed={refused} className="mt-3.5 justify-center" />
        </div>
      }
      onEscape={handleKeep}
      onOut={handleOut}
    />
  );
};
