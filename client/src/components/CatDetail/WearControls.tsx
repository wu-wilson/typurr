import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '../common/Button';
import { Checkbox } from '../common/Checkbox';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { CHANGE_FAILED } from '../Notices/copy';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeView } from '../../hooks/useCafeView';
import { useChangeLine } from '../../hooks/useChangeLine';
import { useIntoView } from '../../hooks/useIntoView';
import { onSeatsChange, useOutToggle } from '../../hooks/useOutToggle';
import { useWear } from '../../hooks/useWear';
import { usePlayer } from '../../store/player';

import { middleOf } from '../../lib/geometry';

import { catName } from '../../constants/cats';
import { SEATS } from '../../constants/economy';

interface FullLineProps {
  name: string;
  onChoose: () => void;
}

const FullLine: React.FC<FullLineProps> = ({ name, onChoose }) => (
  <Message tone="news" title={`The cafe fits ${SEATS}.`} className="mt-2">
    Choose who goes home and {name} takes their spot.{' '}
    <button type="button" className="lnk tap relative whitespace-nowrap" onClick={onChoose}>
      Choose who's out
    </button>
  </Message>
);

interface WearLine {
  cat: string;
  previous: string;
}

interface WearControlsProps {
  id: string;
  catRef: React.RefObject<HTMLElement | null>;
}

export const WearControls: React.FC<WearControlsProps> = ({ id, catRef }) => {
  const navigate = useNavigate();
  const wear = useWear();
  const phone = useBreakpoint() === 'phone';
  const worn = usePlayer((state) => state.worn);
  const draft = useCafeView((state) => state.draft);
  const waiting = useCafeView((state) => state.waiting);
  const { out, toggle, failed } = useOutToggle(id);
  const wearChange = useChangeLine(id, (state) => state.worn ?? '');
  const [fullFor, setFullFor] = useState<string | null>(null);
  const [line, setLine] = useState<WearLine | null>(null);
  const name = catName(id);
  const wearing = worn === id;
  const previous = line?.cat === id ? catName(line.previous) : undefined;
  const seats = draft ?? out;
  const full = draft ? phone && waiting === id : fullFor === id;
  const wearRefused = wearChange.failed === id;
  const outRefused = failed === id;
  const wearLineRef = useIntoView(wearRefused);
  const outLinesRef = useIntoView(full ? 'full' : outRefused);

  useEffect(() => onSeatsChange(() => setFullFor(null)), []);

  const handleWear = (): void => {
    const before = line?.previous ?? worn;
    const next = before && before !== id ? { cat: id, previous: before } : null;
    setLine(next);
    void wearChange.send(id, () => wear(id, middleOf(catRef.current))).then((saved) => {
      const back = line?.cat === usePlayer.getState().worn ? line : null;
      if (!saved) setLine((now) => (now === next ? back : now));
    });
  };
  const handleToggle = (): void => {
    if (draft) useCafeView.getState().toggle(id);
    else setFullFor(toggle(id) === 'full' ? id : null);
  };
  const handleChoose = (): void => {
    if (!draft) useCafeView.getState().choose(out, id);
    navigate('/cafe');
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        {wearing ? (
          <Button size="lg" variant="secondary" full aria-disabled className="aria-disabled:text-ink-2">
            You're wearing {name}
          </Button>
        ) : (
          <Button size="lg" variant={draft && !phone ? 'secondary' : 'primary'} full onClick={handleWear}>
            Wear this look
          </Button>
        )}
        {wearing && previous && <p className="text-pretty text-small text-ink-3">{previous}'s still in the cafe. Pick any cat to change again.</p>}
        <LiveRegion ref={wearLineRef} className="empty:-mt-2">
          {wearRefused && <Message title={CHANGE_FAILED} />}
        </LiveRegion>
      </div>
      <div className="border-t border-line-soft py-0.5 md:py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 md:flex-col md:items-start">
          <Checkbox checked={seats.includes(id)} onChange={handleToggle}>
            Out in the cafe
          </Checkbox>
          <span className="text-label text-ink-3 md:ml-[22px]">
            {SEATS - seats.length} of {SEATS} seats free
          </span>
        </div>
        <LiveRegion ref={outLinesRef}>
          {full && <FullLine name={name} onChoose={handleChoose} />}
          {outRefused && <Message title={CHANGE_FAILED} className="mt-2" />}
        </LiveRegion>
      </div>
    </>
  );
};
