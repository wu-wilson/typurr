import React from 'react';

import { FriendName } from './FriendName';
import { NoteTitle } from './OutcomeWords';
import { ResultStrip } from '../Results/ResultStrip';
import { SignInStrip } from '../Results/SignInStrip';

import type { AnswerNote } from './outcome';

interface AnswerStripProps {
  note: AnswerNote;
  name: string | null;
}

const NoteBody: React.FC<AnswerStripProps> = ({ note, name }) => {
  switch (note) {
    case 'signIn':
      return "They'll see your first name.";
    case 'refused':
      return "That test didn't add up.";
    case 'taken':
    case 'expired':
      return (
        <>
          <FriendName name={name} /> won't see your score, but it's in your stats.
        </>
      );
    case 'unsent':
    case 'earlier':
      return 'This test is still in your stats.';
  }
};

export const AnswerStrip: React.FC<AnswerStripProps> = ({ note, name }) => {
  const words = (
    <>
      <b className="font-medium text-ink">
        <NoteTitle note={note} name={name} />
      </b>{' '}
      <NoteBody note={note} name={name} />
    </>
  );
  if (note === 'signIn') return <SignInStrip>{words}</SignInStrip>;

  return (
    <ResultStrip>
      <p className="text-pretty">{words}</p>
    </ResultStrip>
  );
};
