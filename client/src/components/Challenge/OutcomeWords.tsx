import React from 'react';

import { FriendName } from './FriendName';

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

export const NOTE_TITLES: Record<AnswerNote, string> = {
  taken: 'Someone got here first.',
  expired: 'This challenge ran out.',
  unsent: "Your score couldn't be sent.",
  earlier: 'Only your first finish counts.',
};
