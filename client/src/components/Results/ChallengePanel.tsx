import React from 'react';

import { NameBox } from './NameBox';
import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useChallengeLink } from '../../hooks/useChallengeLink';
import { useHoldNews } from '../../hooks/useChallengeNews';
import { useNameEditor } from '../../hooks/useNameEditor';
import { useSecondPress } from '../../hooks/useSecondPress';
import { useShareLink } from '../../hooks/useShareLink';

import type { TestResult } from '../../hooks/useTestResult';

interface LineProps {
  problem: string | null;
  className: string;
  children: string;
}

const Line: React.FC<LineProps> = ({ problem, className, children }) => (
  <div className={`grid items-center ${className}`}>
    <p className={`col-start-1 row-start-1 text-pretty ${problem ? 'invisible' : ''}`}>{children}</p>
    <LiveRegion className="col-start-1 row-start-1">{problem && <Message title={problem} />}</LiveRegion>
  </div>
);

interface ChallengePanelProps {
  result: TestResult;
}

export const ChallengePanel: React.FC<ChallengePanelProps> = ({ result }) => {
  const phone = useBreakpoint() === 'phone';
  const { link, failed, retry } = useChallengeLink(result);
  const { label, state, share } = useShareLink();
  const nameEditor = useNameEditor();
  const isSecondPress = useSecondPress();
  useHoldNews();

  const handleRetry = (event: React.MouseEvent): void => {
    event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus({ preventScroll: true });
    retry();
  };
  const handleLinkDoubleClick = (event: React.MouseEvent): void => {
    window.getSelection()?.selectAllChildren(event.currentTarget);
  };
  const handleShare = (event: React.MouseEvent): void => {
    if (isSecondPress(event)) return;
    nameEditor.keep();
    if (link) share(link);
  };

  return (
    <div className="flex flex-col max-md:px-1">
      <Line problem={nameEditor.problem} className="text-body text-ink-2 md:text-small">
        See who types the same words faster.
      </Line>
      <NameBox editor={nameEditor} className="mt-3.5" />
      <div className="mt-2 flex min-h-11 items-center rounded bg-wash px-3 md:min-h-[38px] md:pointer-coarse:min-h-11">
        {link && (
          <p onDoubleClick={handleLinkDoubleClick} className="min-w-0 select-all truncate text-body">
            {link.replace(/^https?:\/\//, '')}
          </p>
        )}
        {!link && !failed && <LoadingLine>Getting your link</LoadingLine>}
        <LiveRegion>
          {failed && (
            <Message title="Your link didn't load.">
              <button type="button" onClick={handleRetry} className="lnk tap relative">
                Try again
              </button>
            </Message>
          )}
        </LiveRegion>
      </div>
      <Button size={phone ? 'lg' : 'md'} variant={phone ? 'primary' : 'secondary'} full aria-disabled={link === null} onClick={handleShare} className="mt-2">
        {label}
      </Button>
      <Line problem={state === 'failed' ? "The link didn't copy. Select it instead." : null} className="mt-3 text-small text-ink-3">
        The link works once and lasts a week.
      </Line>
      <LiveRegion className="sr-only">{state === 'copied' && 'Link copied.'}</LiveRegion>
    </div>
  );
};
