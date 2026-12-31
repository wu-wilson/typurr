import React from 'react';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';

import type { ShareImage } from '../../hooks/useShareImage';

const SAVE_LABEL = { idle: 'Save image', saving: 'Saving image', retrying: 'Saving image', saved: 'Saved', failed: 'Save image' } as const;

interface ImageFailedProps {
  retrying: boolean;
  onRetry: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

const ImageFailed: React.FC<ImageFailedProps> = ({ retrying, onRetry, headingRef }) => {
  useRetryFocus(retrying, headingRef);

  return (
    <Message title="The image didn't save." className="mt-2 justify-center md:justify-end">
      It's only the picture, not your result.{' '}
      <button
        type="button"
        aria-disabled={retrying}
        onClick={retrying ? undefined : onRetry}
        className={`tap relative ${retrying ? 'font-medium text-ink-3' : 'lnk'}`}
      >
        {retrying ? 'Saving' : 'Try again'}
      </button>
    </Message>
  );
};

interface ResultActionsProps {
  share: ShareImage;
  phone: boolean;
  practice: boolean;
  onNext: () => void;
  onSameWords?: () => void;
  action?: React.ReactNode;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

export const ResultActions: React.FC<ResultActionsProps> = ({ share, phone, practice, onNext, onSameWords, action, headingRef }) => {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const next = practice ? 'Practice again' : 'Next test';
  const retrying = share.state === 'retrying';
  const saving = share.state === 'saving' || retrying;

  const status = (
    <LiveRegion ref={share.lineRef} className="text-small text-ink-2 max-md:text-center md:absolute md:right-0 md:top-full md:text-right">
      {share.file && (
        <p className="mt-2">
          <b className="font-medium text-ink">{share.file}</b> is in your downloads.
        </p>
      )}
      {(share.state === 'failed' || retrying) && <ImageFailed retrying={retrying} onRetry={share.save} headingRef={headingRef} />}
    </LiveRegion>
  );

  if (phone) {
    return (
      <div className="mt-3.5 flex flex-col">
        <Button size="lg" full onClick={onNext}>
          {next}
        </Button>
        <div className="mt-1.5 flex flex-wrap justify-center gap-x-7 text-body has-[>:nth-child(3)]:gap-x-[clamp(8px,50vw-172px,20px)]">
          {onSameWords && (
            <button type="button" onClick={onSameWords} className="lnk min-h-11">
              Same words
            </button>
          )}
          {action}
          <button type="button" aria-disabled={saving} onClick={saving ? undefined : share.save} className={`min-h-11 ${saving ? 'font-medium text-ink-3' : 'lnk'}`}>
            {SAVE_LABEL[share.state]}
          </button>
        </div>
        {status}
      </div>
    );
  }
  return (
    <div className="ml-auto flex items-center gap-2">
      <Button onClick={onNext}>
        {next}
        {quickRestart === 'tab' && <kbd className="pointer-coarse:hidden">tab</kbd>}
      </Button>
      {onSameWords && (
        <Button variant="secondary" onClick={onSameWords}>
          Same words
        </Button>
      )}
      {action}
      <Button variant="ghost" aria-disabled={saving} onClick={share.save}>
        {SAVE_LABEL[share.state]}
      </Button>
      {status}
    </div>
  );
};
