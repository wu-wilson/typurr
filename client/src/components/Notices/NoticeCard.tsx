import React, { useEffect, useRef, useState } from 'react';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';

import { focusMain, isFocusLost } from '../../lib/focus';

import type { PageMessage } from '../../hooks/usePageMessage';

interface CardProps {
  message: PageMessage;
  /** Whether it comes to a page already open, which makes room for it as it fades in. */
  late: boolean;
  className: string;
}

/**
 * The card in its room, each message fading in. One that takes another's place takes its room too.
 * @param props - The message, whether it comes late and the space around it
 * @returns The card with its one step
 */
const Card: React.FC<CardProps> = ({ message, late, className }) => {
  // Settled as it mounts, so making room is never cut short or played again.
  const [makesRoom] = useState(late);
  const { key, title, body, step } = message;

  // On one line from desktop up it's 44px with a step or without, so one taking another's place moves nothing under it.
  // Where larger text leaves the words under 9em beside it, the step drops under them.
  return (
    <div className={`grid ${makesRoom ? 'notice-room' : ''}`}>
      <div className="min-h-0">
        <div className={className}>
          <div key={key} className={`notice-in flex min-h-11 w-fit flex-wrap items-center gap-x-[18px] gap-y-2 rounded border border-line-strong bg-surface py-2.5 pl-4 text-ui text-ink-2 shadow-card ${step ? 'pr-3 md:py-1.5 md:pr-2' : 'pr-4'}`}>
            <p className="min-w-0 flex-[1_1_9em] text-pretty">
              <b className="font-medium text-ink">{title}</b>
              {body && ` ${body}`}
            </p>
            {step && (
              <Button variant="secondary" size="sm" data-sign-in={step.signIn} aria-disabled={step.waiting} onClick={step.waiting ? undefined : step.press}>
                {step.label}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface NoticeCardProps {
  /** What the page has to say, or null for nothing. */
  message: PageMessage | null;
  /** The test on the page, on the typing screen, each of which opens with its message's room already made. */
  test?: number;
  /** Classes for the space around it while it shows. */
  className: string;
}

/**
 * A page's message as a small white card, with its one step.
 * @param props - The message, the test on the page and the space around the card
 * @returns The card, in a polite live region that stays mounted
 */
export const NoticeCard: React.FC<NoticeCardProps> = ({ message, test, className }) => {
  // The page, or the test on it, that has opened, after which a message comes late. Null until the page has.
  const opened = useRef<number | null | undefined>(null);
  useEffect(() => {
    opened.current = test;
  }, [test]);

  // A sign out or a test sent again takes its line, and the step with focus on it, as it lands.
  const waiting = message?.step?.waiting ?? false;
  const wasWaiting = useRef(waiting);
  useEffect(() => {
    if (wasWaiting.current && !waiting && isFocusLost()) focusMain();
    wasWaiting.current = waiting;
  }, [waiting]);

  return <LiveRegion>{message && <Card message={message} late={opened.current === test} className={className} />}</LiveRegion>;
};
