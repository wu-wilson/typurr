import React, { useEffect, useRef, useState } from 'react';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';

import { focusMain, isFocusLost } from '../../lib/focus';

import type { PageMessage } from '../../hooks/usePageMessage';

interface CardProps {
  message: PageMessage;
  late: boolean;
  className: string;
}

const Card: React.FC<CardProps> = ({ message, late, className }) => {
  const [lateAsMounted] = useState(late);
  const { key, title, body, step } = message;

  return (
    <div className={`grid ${lateAsMounted ? 'notice-room' : ''}`}>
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
  message: PageMessage | null;
  test?: number;
  className: string;
}

export const NoticeCard: React.FC<NoticeCardProps> = ({ message, test, className }) => {
  const opened = useRef<{ test?: number } | null>(null);
  useEffect(() => {
    opened.current = { test };
  }, [test]);

  const waiting = message?.step?.waiting ?? false;
  const wasWaiting = useRef(waiting);
  useEffect(() => {
    if (wasWaiting.current && !waiting && isFocusLost()) focusMain();
    wasWaiting.current = waiting;
  }, [waiting]);

  const wasOpen = opened.current !== null;
  const sameTest = opened.current?.test === test;
  return <LiveRegion>{message && <Card message={message} late={wasOpen && sameTest} className={className} />}</LiveRegion>;
};
