import React from 'react';

import { FriendName } from './FriendName';
import { NoteTitle } from './OutcomeWords';
import { SentStrip } from './SentStrip';
import { ResultStrip } from '../Results/ResultStrip';
import { SignInStrip } from '../Results/SignInStrip';

import type { AnswerNote } from './outcome';
import type { DoneChallenge } from '../../types/challenge';

interface NoteBodyProps {
  note: Exclude<AnswerNote, 'sending' | 'sent'>;
  name: string | null;
}

export const NoteBody: React.FC<NoteBodyProps> = ({ note, name }) => {
  switch (note) {
    case 'signIn':
      return "They'll see your first name.";
    case 'refused':
      return "That test didn't add up.";
    case 'unsaved':
      return 'It goes once this test saves.';
    case 'taken':
    case 'expired':
      return (
        <>
          <FriendName name={name} /> won't see your score, but it's in your stats.
        </>
      );
    case 'own':
    case 'unsent':
    case 'earlier':
      return 'This test is still in your stats.';
  }
};

interface AnswerStripProps {
  note: AnswerNote;
  challenge: DoneChallenge;
}

export const AnswerStrip: React.FC<AnswerStripProps> = ({ note, challenge: { id, them } }) => {
  const { name } = them;
  if (note === 'sending' || note === 'sent') return <SentStrip id={id} name={name} sending={note === 'sending'} />;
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
