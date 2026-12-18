import React, { useEffect, useRef } from 'react';

import { CatInfo } from './CatInfo';
import { WearControls } from './WearControls';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { Swatches } from '../common/Swatches';
import { formatSpeed } from '../Results/format';
import { spokenDate } from '../Stats/statsCopy';

import { useCatPage } from '../../hooks/useCatPage';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { CAST_BY_ID } from '../../constants/cats';

import type { ImageStatus } from '../../hooks/useImageStatus';
import type { CatPage } from '../../types/api';
import type { ChangeOutcome } from '../../types/player';

/**
 * A box's place among yours, like 2nd or 23rd.
 * @param n - The place, from 1
 * @returns The place with its suffix
 */
function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
}

/**
 * The cat's look: its six seed colors and whose they are, tried on across the whole page while a mouse points at it.
 * @param props - The cat
 * @returns The look's row
 */
const LookRow: React.FC<{ id: string }> = ({ id }) => {
  const worn = usePlayer((state) => state.worn);
  const setPreviewCat = useUi((state) => state.setPreviewCat);
  const name = CAST_BY_ID.get(id)?.name ?? id;

  // A look left showing when the page changes cat or closes goes with it.
  useEffect(() => () => setPreviewCat(null), [id, setPreviewCat]);

  return (
    <div
      className="flex items-center gap-2.5"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setPreviewCat(id === worn ? null : id)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setPreviewCat(null)}
    >
      <Swatches cat={id} />
      <span className="text-label text-ink-3">{name}'s look</span>
    </div>
  );
};

interface CatFactsProps {
  id: string;
  /** When the cat was met and its box, or null for a cat not met. */
  met: { metAt: string; box: number } | null;
  /** Tests and best together, or null until they load. */
  together: CatPage | null;
}

/**
 * The cat's facts in two columns: its trait, tests and best together, and when and in which box you unlocked it.
 * @param props - The cat, when it was unlocked, and your figures together, which join once they load
 * @returns The facts
 */
const CatFacts: React.FC<CatFactsProps> = ({ id, met, together }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-small">
    <dt className="text-ink-3">Trait</dt>
    <dd className="text-ink-2">{CAST_BY_ID.get(id)?.trait}</dd>
    {together && (
      <>
        <dt className="text-ink-3">Tests together</dt>
        <dd className="font-mono">{together.testsTogether}</dd>
        <dt className="text-ink-3">Best together</dt>
        {/* A best not set yet says so in words, never a zero that reads as a score. */}
        {together.bestTogether === null ? <dd className="text-ink-3">none yet</dd> : <dd className="font-mono">{formatSpeed(together.bestTogether)} wpm</dd>}
      </>
    )}
    {met && (
      <>
        <dt className="text-ink-3">Unlocked</dt>
        <dd className="text-ink-2">
          {spokenDate(met.metAt)}, in your {ordinal(met.box)} box
        </dd>
      </>
    )}
  </dl>
);

interface CatBodyProps {
  id: string;
  picture: ImageStatus;
  onRetryPicture: () => void;
  /** Wears the cat, resolving once the server answers. */
  onWear: () => Promise<ChangeOutcome>;
}

/**
 * A cat's page under its stage, in desktop's panel and on a phone's page alike: who it is, its look, controls and facts.
 * @param props - The cat, how its picture loaded and a way to load it again, and what wearing does
 * @returns The page's body
 */
export const CatBody: React.FC<CatBodyProps> = ({ id, picture, onRetryPicture, onWear }) => {
  const { met, together, error, retry } = useCatPage(id);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A line's Try again goes as it tries, so focus moves to the cat's name, and a line that comes back is announced.
  const retryFromName = (again: () => void) => (): void => {
    headingRef.current?.focus();
    again();
  };

  return (
    <>
      <CatInfo id={id} headingRef={headingRef} pictureFailed={picture === 'failed'} onRetryPicture={retryFromName(onRetryPicture)} />
      <LookRow id={id} />
      <WearControls id={id} onWear={onWear} />
      <CatFacts id={id} met={met} together={together} />
      {/* While it's empty, the region for the figures' line takes back the gap the page puts before it. */}
      <LiveRegion className="empty:-mt-3.5">
        {error && (
          <Message title={error}>
            Everything else here works.{' '}
            <button type="button" className="lnk tap relative" onClick={retryFromName(retry)}>
              Try again
            </button>
          </Message>
        )}
      </LiveRegion>
    </>
  );
};
