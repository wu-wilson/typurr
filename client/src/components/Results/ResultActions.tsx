import React from 'react';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { Key } from '../Test/Key';

import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';

import type { ShareImage } from '../../hooks/useShareImage';

const SAVE_LABEL = { idle: 'Save image', saving: 'Saving image', retrying: 'Saving image', saved: 'Saved', failed: 'Save image' } as const;

interface ImageFailedProps {
  retrying: boolean;
  onRetry: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

/**
 * The line when the image didn't save, with Try again in it.
 * @param props - Whether a retry is on its way, what Try again does, and the results' heading, where focus goes once a
 *   retry works and the line goes
 * @returns The line
 */
const ImageFailed: React.FC<ImageFailedProps> = ({ retrying, onRetry, headingRef }) => {
  useRetryFocus(retrying, headingRef);

  return (
    <Message title="The image didn't save." className="mt-2 justify-center md:justify-end">
      Your result is fine. It&apos;s only the picture.{' '}
      {/* One button through the retry, quiet while it waits, so focus stays on it and a keyboard's next Enter can't
          start the next test in its place. */}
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
  /** Save image, which the results hold so its state outlasts a layout swap. */
  share: ShareImage;
  phone: boolean;
  onNext: () => void;
  onSameWords: () => void;
  /** The results' heading, where focus goes once the image's retry works. */
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

/**
 * What to do after a result: Next test, filled, then Same words and Save image, quieter.
 * @param props - Save image, whether it's a phone, what Next test and Same words do, and the results' heading
 * @returns The actions at the row's end, Next test showing Tab while Quick restart is on, or across the column on a
 *   phone, over Save image's status
 */
export const ResultActions: React.FC<ResultActionsProps> = ({ share, phone, onNext, onSameWords, headingRef }) => {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const retrying = share.state === 'retrying';
  const saving = share.state === 'saving' || retrying;

  // Saving shows a quiet label, then names the file, and a failure says the result is fine, with Try again in the line.
  // From desktop up the line hangs under the results, in the space kept free below them, so they don't move as it comes.
  const status = (
    <LiveRegion className="text-small text-ink-2 max-md:text-center md:absolute md:right-0 md:top-full md:text-right">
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
          Next test
        </Button>
        <div className="mt-1.5 flex justify-center gap-7 text-body">
          <button type="button" onClick={onSameWords} className="lnk min-h-11">
            Same words
          </button>
          {/* One button through the save, a quiet label while it waits, so focus stays on it. */}
          <button type="button" aria-disabled={saving} onClick={saving ? undefined : share.save} className={`min-h-11 ${saving ? 'font-medium text-ink-3' : 'lnk'}`}>
            {SAVE_LABEL[share.state]}
          </button>
        </div>
        {status}
      </div>
    );
  }
  return (
    <div className="ml-auto flex flex-wrap items-center justify-end gap-x-2">
      <Button onClick={onNext}>
        Next test
        {quickRestart === 'tab' && <Key className="[@media(pointer:coarse)]:hidden">tab</Key>}
      </Button>
      <Button variant="secondary" onClick={onSameWords}>
        Same words
      </Button>
      <Button variant="ghost" aria-disabled={saving} onClick={saving ? undefined : share.save}>
        {SAVE_LABEL[share.state]}
      </Button>
      {status}
    </div>
  );
};
