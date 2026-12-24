import React from 'react';
import { Link } from 'react-router';

import { UnsavedLine } from './UnsavedLine';
import { Button } from '../common/Button';
import { KibbleBar, KibbleIcon } from '../common/Kibble';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';

import type { KibbleNews as News } from './kibble';

interface KibbleNewsProps {
  /** What to say, for anyone but a guest, whose note says it instead. */
  news: Exclude<News, { kind: 'guest' }>;
  /** Opens the starter boxes, before the first cat. */
  onMeetFirstCat: () => void;
  /** Sends a test that didn't save again. */
  onRetry: () => void;
  /** The results' heading, where focus goes when a retry takes Try again away. */
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

/**
 * The kibble line under the results card: what this test earned and what's left, a save's trouble, or the first boxes.
 * @param props - The news, what Unlock your first cat and Try again do, and the results' heading
 * @returns The line
 */
export const KibbleNews: React.FC<KibbleNewsProps> = ({ news, onMeetFirstCat, onRetry, headingRef }) => {
  if (news.kind === 'saving') {
    const { likely } = news;
    // The line it should land as keeps its room unseen, so on a phone Next test stays put as it comes.
    return (
      <div className="grid items-center">
        <LoadingLine className="col-start-1 row-start-1">Saving</LoadingLine>
        {likely && likely.kind !== 'guest' && (
          <div className="invisible col-start-1 row-start-1">
            <KibbleNews news={likely} onMeetFirstCat={onMeetFirstCat} onRetry={onRetry} headingRef={headingRef} />
          </div>
        )}
      </div>
    );
  }
  if (news.kind === 'unsaved') return <UnsavedLine reason={news.reason} retrying={news.retrying} onRetry={onRetry} headingRef={headingRef} />;
  // Outlined, so Next test stays the one filled button.
  if (news.kind === 'boxes') {
    return (
      <Message
        tone="news"
        title="No kibble yet (it starts with your first cat)."
        action={
          <Button variant="secondary" size="sm" onClick={onMeetFirstCat}>
            Unlock your first cat
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex items-center gap-2.5 text-small text-ink-2">
      <KibbleIcon />
      {news.kibble !== null && <KibbleBar value={news.kibble} />}
      <p className="min-w-0 flex-1">
        {/* The gap before the link belongs to the words, so a link that wraps starts its line flush. */}
        <span className="md:mr-1.5">
          <b className="font-medium text-ink">{news.lead}</b>
          {news.toNext && ` ${news.toNext}`}
          {news.rule && ` ${news.rule}`}
        </span>{' '}
        {/* A phone's tab bar has the Shop a tap away. */}
        {news.enough && (
          <Link to="/shop" className="lnk tap relative whitespace-nowrap max-md:hidden">
            Go to the shop
          </Link>
        )}
      </p>
    </div>
  );
};
