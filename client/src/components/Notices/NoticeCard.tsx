import React, { useEffect, useRef, useState } from 'react';

import { Button, ButtonLink } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';

import { useAfterDelay } from '../../hooks/useAfterDelay';

import { appInert, focusMain, isFocusLost } from '../../lib/focus';

import { ANNOUNCE_DELAY_MS } from '../../constants/config';

import type { MessageStep, PageMessage } from '../../hooks/usePageMessage';

let lastReadOnce: PageMessage['key'] = null;

const StepButton: React.FC<{ step: MessageStep }> = ({ step }) => {
  if ('to' in step) {
    return (
      <ButtonLink variant="secondary" size="sm" to={step.to}>
        {step.label}
      </ButtonLink>
    );
  }
  return (
    <Button variant="secondary" size="sm" data-sign-in={step.signIn} aria-disabled={step.waiting} onClick={step.press}>
      {step.label}
    </Button>
  );
};

interface MessageBoxProps {
  message: PageMessage;
  late: boolean;
}

const MessageBox: React.FC<MessageBoxProps> = ({ message, late }) => {
  const { key, title, body, step, readOnce = false } = message;
  const [readBefore] = useState(readOnce && !late && key === lastReadOnce);
  const unread = readOnce && !readBefore;
  const readable = useAfterDelay(unread, ANNOUNCE_DELAY_MS);

  useEffect(() => {
    if (readable && !appInert()) lastReadOnce = key;
  }, [readable, key]);

  return (
    <div
      aria-live={readBefore ? 'off' : undefined}
      className={`notice-in flex min-h-11 w-fit flex-wrap items-center gap-x-[18px] gap-y-2 rounded border border-line-strong bg-surface py-2.5 pl-4 text-ui text-ink-2 shadow-card ${step ? 'pr-3 md:py-1.5 md:pr-2' : 'pr-4'} ${unread && !readable ? 'invisible' : ''}`}
    >
      <p className="min-w-0 flex-[1_1_9em] text-pretty">
        <b className="font-medium text-ink">{title}</b>
        {body && ` ${body}`}
      </p>
      {step && <StepButton step={step} />}
    </div>
  );
};

interface MessageCardProps extends MessageBoxProps {
  className: string;
}

const MessageCard: React.FC<MessageCardProps> = ({ message, late, className }) => {
  const [lateAsMounted] = useState(late);

  return (
    <div className={`grid ${lateAsMounted ? 'notice-room' : ''}`}>
      <div className="min-h-0">
        <div className={className}>
          <MessageBox key={message.key} message={message} late={late} />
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
  const [opened, setOpened] = useState<{ test?: number } | null>(null);
  useEffect(() => setOpened({ test }), [test]);

  const waiting = message?.step?.waiting ?? false;
  const wasWaiting = useRef(waiting);
  useEffect(() => {
    if (wasWaiting.current && !waiting && isFocusLost()) focusMain();
    wasWaiting.current = waiting;
  }, [waiting]);

  const wasOpen = opened !== null;
  const sameTest = opened?.test === test;
  return <LiveRegion>{message && <MessageCard message={message} late={wasOpen && sameTest} className={className} />}</LiveRegion>;
};
