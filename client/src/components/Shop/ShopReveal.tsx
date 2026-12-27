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
  cat: string | null;
  onClose: () => void;
}

export const ShopReveal: React.FC<ShopRevealProps> = ({ cat, onClose }) => {
  const worn = usePlayer((state) => state.worn);
  const [wornBefore, setWornBefore] = useState(worn);
  if (worn && worn !== wornBefore && worn !== cat) setWornBefore(worn);
  const setPreviewCat = useUi((state) => state.setPreviewCat);
  const wipe = useLookWipe();
  const wear = useWear();
  const { failed, send } = useChangeLine(undefined, (state) => state.worn ?? '');
  const [sending, setSending] = useState(false);
  const refused = cat !== null && failed === cat;
  const noteRef = useIntoView(refused);
  const name = cat ? catName(cat) : '';
  const nameBefore = wornBefore ? catName(wornBefore) : '';

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      useUi.getState().setPreviewCat(null);
    };
  }, []);

  const handleOut = (origin: ScreenPoint | null): void =>
    wipe(() => {
      if (mounted.current) setPreviewCat(cat);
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
          <Button size="lg" aria-disabled={sending} onClick={sending ? undefined : handleWear}>
            {sending ? 'Saving' : 'Wear this look'}
          </Button>
          <Button size="lg" variant="secondary" aria-disabled={sending} onClick={handleKeep}>
            Keep {nameBefore}'s look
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
