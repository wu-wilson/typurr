import React from 'react';

import { FriendName } from './FriendName';

import { usePlayer } from '../../store/player';

import type { AnswerNote } from './outcome';
import type { DoneChallenge } from '../../types/challenge';

interface OutcomeWordsProps {
  challenge: DoneChallenge;
}

export const Headline: React.FC<OutcomeWordsProps> = ({ challenge: { you, them } }) => {
  const lead = you.wpm - them.wpm;
  if (lead === 0) return `You tied at ${you.wpm} wpm.`;
  if (lead > 0) {
    return (
      <>
        You beat <FriendName name={them.name} midSentence /> by {lead} wpm.
      </>
    );
  }
  return (
    <>
      <FriendName name={them.name} /> beat you by {-lead} wpm.
    </>
  );
};

export const ScoreSoFar: React.FC<OutcomeWordsProps> = ({ challenge: { them, wins } }) => {
  if (!wins) return null;
  if (wins.you > wins.them) return `You lead ${wins.you} to ${wins.them}`;
  if (wins.you < wins.them) {
    return (
      <>
        <FriendName name={them.name} /> leads {wins.them} to {wins.you}
      </>
    );
  }
  if (wins.you === 0) return 'No wins yet';
  return wins.you === 1 ? 'One win each' : `${wins.you} wins each`;
};

interface NoteTitleProps {
  note: AnswerNote;
  name: string | null;
}

export const NoteTitle: React.FC<NoteTitleProps> = ({ note, name }) => {
  const yours = usePlayer((state) => state.challengeName);
  switch (note) {
    case 'signIn':
      return (
        <>
          Sign in to show <FriendName name={name} midSentence /> your score.
        </>
      );
    case 'refused':
      return "This score can't be sent.";
    case 'sending':
    case 'sent':
      return (
        <>
          Sent to <FriendName name={name} midSentence />
          {yours !== null && (
            <>
              {' '}
              as <FriendName name={yours} />
            </>
          )}
          .
        </>
      );
    case 'unsaved':
      return (
        <>
          Not sent to <FriendName name={name} midSentence /> yet.
        </>
      );
    case 'taken':
      return 'Someone got here first.';
    case 'expired':
      return 'This challenge ran out.';
    case 'own':
      return 'This is your own challenge.';
    case 'unsent':
      return "Your score couldn't be sent.";
    case 'earlier':
      return 'Only your first finish counts.';
  }
};
