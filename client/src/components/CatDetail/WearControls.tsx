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
  /** The cat that asked to come out. */
  name: string;
  onChoose: () => void;
}

/**
 * The full cafe's line under Out in the cafe: the limit, how the cat gets a seat, and Choose who's out.
 * @param props - The cat that asked to come out, and what Choose who's out does
 * @returns The line
 */
const FullLine: React.FC<FullLineProps> = ({ name, onChoose }) => (
  <Message tone="news" title={`The cafe fits ${SEATS}.`} className="mt-2">
    Choose who goes home and {name} takes their spot.{' '}
    <button type="button" className="lnk tap relative whitespace-nowrap" onClick={onChoose}>
      Choose who's out
    </button>
  </Message>
);

/** A change of look made on the page: the cat worn now, and where the cat worn before went. */
interface WearLine {
  cat: string;
  previous: string;
}

interface WearControlsProps {
  id: string;
  /** The cat on the stage, where the new look's wipe starts. */
  catRef: React.RefObject<HTMLElement | null>;
}

/**
 * Wear this look, the page's one filled button, then Out in the cafe, apart, since wearing a cat isn't letting it roam.
 * @param props - The cat, and the cat on the stage, where wearing it starts the new look's wipe
 * @returns The button, quiet once the cat is worn, and the Out row with the seats free, each over any line about its
 *   change
 */
export const WearControls: React.FC<WearControlsProps> = ({ id, catRef }) => {
  const navigate = useNavigate();
  const wear = useWear();
  const phone = useBreakpoint() === 'phone';
  const worn = usePlayer((state) => state.worn);
  const draft = useCafeView((state) => state.draft);
  const waiting = useCafeView((state) => state.waiting);
  // Moving to the next cat keeps these controls, so each change is named for its cat. A wear's line holds while the
  // cat worn stays as the failure left it.
  const { out, toggle, failed } = useOutToggle(id);
  const wearChange = useChangeLine(id, (state) => state.worn ?? '');
  // The cat that found the cafe full, so moving to the next cat doesn't carry its line along.
  const [fullFor, setFullFor] = useState<string | null>(null);
  const [line, setLine] = useState<WearLine | null>(null);
  const name = catName(id);
  const wearing = worn === id;
  const previous = line?.cat === id ? catName(line.previous) : undefined;
  const seats = draft ?? out;
  // While choosing, a phone's page says why the cat waits, as the bar does from desktop up.
  const full = draft ? phone && waiting === id : fullFor === id;
  const wearRefused = wearChange.failed === id;
  const outRefused = failed === id;
  // Each line comes up under the button or the box, where the window may end, so it comes into view.
  const wearLineRef = useIntoView(wearRefused);
  const outLinesRef = useIntoView(full ? 'full' : outRefused);

  // The line explains the seats the cat found, so any change to them takes it down, even one put back later, as from
  // the grid or another cat's page.
  useEffect(() => onSeatsChange(() => setFullFor(null)), []);

  // A chain of changes keeps the first cat's name as where the last cat went, and wearing that cat again clears it.
  const handleWear = (): void => {
    const before = line?.previous ?? worn;
    const next = before && before !== id ? { cat: id, previous: before } : null;
    setLine(next);
    void wearChange.send(id, () => wear(id, middleOf(catRef.current))).then((saved) => {
      // The line before may be from a wear that didn't save either, so it comes back only while it names the worn cat.
      const back = line?.cat === usePlayer.getState().worn ? line : null;
      if (!saved) setLine((now) => (now === next ? back : now));
    });
  };
  // While choosing, the box ticks the cat as its tile does, kept only at Done. A full cafe leaves the box as it is and
  // says why under it until the seats change.
  const handleToggle = (): void => {
    if (draft) useCafeView.getState().toggle(id);
    else setFullFor(toggle(id) === 'full' ? id : null);
  };
  // Choosing takes the whole grid, so the page leaves for the cafe, without putting focus back on a tile, since the bar
  // takes it.
  const handleChoose = (): void => {
    if (!draft) useCafeView.getState().choose(out, id);
    navigate('/cafe');
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        {wearing ? (
          // It states what's true, so it rests on the wash with text that stays readable. It rests through aria-disabled,
          // so focus stays on it as Wear this look turns into it.
          <Button size="lg" variant="secondary" full aria-disabled className="aria-disabled:text-ink-2">
            You're wearing {name}
          </Button>
        ) : (
          // Beside the bar's Done from desktop up, it takes an outline.
          <Button size="lg" variant={draft && !phone ? 'secondary' : 'primary'} full onClick={handleWear}>
            Wear this look
          </Button>
        )}
        {wearing && previous && <p className="text-pretty text-small text-ink-3">{previous}'s still in the cafe. Pick any cat to change again.</p>}
        {/* While it's empty, the region takes back the gap before it. */}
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
