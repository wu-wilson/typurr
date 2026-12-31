import React from 'react';

import { NoteBody } from './AnswerStrip';
import { FriendName } from './FriendName';
import { NoteTitle } from './OutcomeWords';
import { ButtonLink } from '../common/Button';
import { LoadingLine } from '../common/LoadingLine';
import { ResultStrip } from '../Results/ResultStrip';

import { useBreakpoint } from '../../hooks/useBreakpoint';

import type { RematchNews } from './rematchNews';

interface RematchWordsProps {
  kind: Exclude<RematchNews['kind'], 'sending'>;
  name: string | null;
}

export const RematchTitle: React.FC<RematchWordsProps> = ({ kind, name }) => {
  const friend = <FriendName name={name} midSentence={kind !== 'theirsFirst'} />;
  switch (kind) {
    case 'sent':
      return <>Sent to {friend}.</>;
    case 'unsaved':
      return <NoteTitle note="unsaved" name={name} />;
    case 'theirsFirst':
      return <>{friend}'s rematch came first.</>;
    case 'unsent':
      return "Your rematch couldn't be sent.";
  }
};

const RematchBody: React.FC<RematchWordsProps> = ({ kind, name }) => {
  if (kind === 'sent') return "Now it's their turn.";
  return kind === 'theirsFirst' ? "Now it's your turn." : <NoteBody note={kind} name={name} />;
};

const RematchLine: React.FC<RematchWordsProps & { className?: string }> = ({ kind, name, className = '' }) => (
  <p className={`min-w-0 text-pretty ${className}`}>
    <b className="font-medium text-ink">
      <RematchTitle kind={kind} name={name} />
    </b>{' '}
    <RematchBody kind={kind} name={name} />
  </p>
);

interface RematchStripProps {
  news: RematchNews;
}

export const RematchStrip: React.FC<RematchStripProps> = ({ news }) => {
  const phone = useBreakpoint() === 'phone';
  if (news.kind === 'sending') {
    return (
      <ResultStrip>
        <div className="grid items-center">
          <LoadingLine className="col-start-1 row-start-1">Sending your rematch</LoadingLine>
          <RematchLine kind="sent" name={news.name} className="invisible col-start-1 row-start-1" />
        </div>
      </ResultStrip>
    );
  }
  return (
    <ResultStrip>
      <RematchLine kind={news.kind} name={news.name} />
      {news.kind === 'theirsFirst' && (
        <ButtonLink to={`/c/${news.id}`} variant="secondary" full={phone} className="max-md:min-h-11 md:-my-1.5 md:ml-auto">
          Start
        </ButtonLink>
      )}
    </ResultStrip>
  );
};
