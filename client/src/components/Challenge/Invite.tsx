import React, { memo } from 'react';

import { FriendName } from './FriendName';
import { CatSprite } from '../common/CatSprite';
import { MysteryBox } from '../common/MysteryBox';
import { CapsLockNote } from '../Test/CapsLockNote';
import { Shelf, ShelfMessage } from '../Test/Shelf';

import { useCapsLock } from '../../hooks/useCapsLock';
import { usePerchScale } from '../../hooks/usePerchScale';

import { catName } from '../../constants/cats';

import type { OpenChallenge } from '../../types/challenge';

interface InviteProps {
  challenge: OpenChallenge;
}

const InviteView: React.FC<InviteProps> = ({ challenge }) => {
  const capsLock = useCapsLock();
  const scale = usePerchScale();
  const { name, catId, wpm } = challenge.them;
  const title = (
    <>
      Can you beat <FriendName name={name} midSentence />'s {wpm} wpm?
    </>
  );

  return (
    <Shelf
      art={catId ? <CatSprite id={catId} scale={scale} label={`${catName(catId)}, sitting on the card`} /> : <MysteryBox scale={2} />}
      artAtStart
      note={capsLock && <CapsLockNote />}
    >
      <ShelfMessage title={title}>Same words, and only your first finish counts.</ShelfMessage>
    </Shelf>
  );
};

export const Invite = memo(InviteView);
