import React from 'react';

import { FriendName } from './FriendName';
import { NOTE_TITLES } from './OutcomeWords';
import { ResultStrip } from '../Results/ResultStrip';

import type { AnswerNote } from './outcome';

interface AnswerStripProps {
  note: AnswerNote;
  name: string | null;
}

export const AnswerStrip: React.FC<AnswerStripProps> = ({ note, name }) => (
  <ResultStrip>
    <p className="text-pretty">
      <b className="font-medium text-ink">{NOTE_TITLES[note]}</b>{' '}
      {note === 'taken' || note === 'expired' ? (
        <>
          <FriendName name={name} /> won't see your score, but it's in your stats.
        </>
      ) : (
        'This test is still in your stats.'
      )}
    </p>
  </ResultStrip>
);
