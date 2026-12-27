import React, { useEffect, useRef } from 'react';

import { CatInfo } from './CatInfo';
import { RetryLine } from './RetryLine';
import { WearControls } from './WearControls';
import { Swatches } from '../common/Swatches';

import { useCatPage } from '../../hooks/useCatPage';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { formatSpeed } from '../../lib/format';
import { spokenDate } from '../../lib/time';

import { CAST_BY_ID, catName } from '../../constants/cats';

import type { ImageStatus } from '../../hooks/useImageStatus';
import type { CatPage } from '../../types/api';

function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
}

const LookRow: React.FC<{ id: string }> = ({ id }) => {
  const worn = usePlayer((state) => state.worn);
  const setPreviewCat = useUi((state) => state.setPreviewCat);

  useEffect(() => () => setPreviewCat(null), [id, setPreviewCat]);

  return (
    <div
      className="flex flex-wrap items-center gap-2.5"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setPreviewCat(id === worn ? null : id)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setPreviewCat(null)}
    >
      <Swatches cat={id} />
      <span className="text-label text-ink-3">{catName(id)}'s look</span>
    </div>
  );
};

interface CatFactsProps {
  id: string;
  met: { metAt: string; box: number } | null;
  together: CatPage | null;
}

const CatFacts: React.FC<CatFactsProps> = ({ id, met, together }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-small">
    <dt className="text-ink-3">Trait</dt>
    <dd className="text-ink-2">{CAST_BY_ID.get(id)?.trait}</dd>
    {together && (
      <>
        <dt className="text-ink-3">Tests together</dt>
        <dd className="font-mono">{together.testsTogether}</dd>
        <dt className="text-ink-3">Best together</dt>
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
  catRef: React.RefObject<HTMLElement | null>;
}

export const CatBody: React.FC<CatBodyProps> = ({ id, picture, onRetryPicture, catRef }) => {
  const { met, together, error, retry } = useCatPage(id);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const retryFromName = (again: () => void) => (): void => {
    headingRef.current?.focus();
    again();
  };

  return (
    <>
      <CatInfo id={id} headingRef={headingRef} pictureFailed={picture === 'failed'} onRetryPicture={retryFromName(onRetryPicture)} />
      <LookRow id={id} />
      <WearControls id={id} catRef={catRef} />
      <CatFacts id={id} met={met} together={together} />
      <RetryLine title={error} onRetry={retryFromName(retry)}>
        Everything else here works.
      </RetryLine>
    </>
  );
};
