import React from 'react';
import { Link } from 'react-router';

import { PRACTICE_LINE } from './kibble';
import { UnsavedLine } from './UnsavedLine';
import { Button } from '../common/Button';
import { KibbleBar, KibbleIcon } from '../common/Kibble';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';
import { EndPractice } from '../Test/EndPractice';

import { useOnboarding } from '../../hooks/useOnboarding';

import type { ResultNews } from './kibble';

interface KibbleNewsProps {
  news: Exclude<ResultNews, { kind: 'guest' }>;
  onRetry: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

export const KibbleNews: React.FC<KibbleNewsProps> = ({ news, onRetry, headingRef }) => {
  const meet = useOnboarding((state) => state.meet);
  if (news.kind === 'saving') {
    const { likely } = news;
    return (
      <div className="grid items-center">
        <LoadingLine className="col-start-1 row-start-1">Saving</LoadingLine>
        {likely && likely.kind !== 'guest' && (
          <div className="invisible col-start-1 row-start-1">
            <KibbleNews news={likely} onRetry={onRetry} headingRef={headingRef} />
          </div>
        )}
      </div>
    );
  }
  if (news.kind === 'unsaved') return <UnsavedLine reason={news.reason} retrying={news.retrying} onRetry={onRetry} headingRef={headingRef} />;
  if (news.kind === 'practice') {
    return (
      <Message tone="news" title={PRACTICE_LINE} className="max-md:justify-center">
        <EndPractice />
      </Message>
    );
  }
  if (news.kind === 'boxes') {
    return (
      <Message
        tone="news"
        title="No kibble yet (it starts with your first cat)."
        action={
          <Button variant="secondary" size="sm" onClick={meet}>
            Unlock your first cat
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex items-center gap-2.5 text-small text-ink-2">
      <KibbleIcon />
      {news.meter !== null && <KibbleBar value={news.meter} />}
      <p className="min-w-0 flex-1">
        <span className="md:mr-1.5">
          <b className="font-medium text-ink">{news.lead}</b>
          {news.toNext && ` ${news.toNext}`}
          {news.rule && ` ${news.rule}`}
        </span>{' '}
        {news.enough && (
          <Link to="/shop" className="lnk tap relative whitespace-nowrap max-md:hidden">
            Go to the shop
          </Link>
        )}
      </p>
    </div>
  );
};
