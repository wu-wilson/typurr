import React from 'react';

import { giftCopy } from './copy';
import { Message } from '../common/Message';

import { useGiftReveal } from '../../hooks/useGiftReveal';
import { usePlayer } from '../../store/player';

/**
 * The line about gifts waiting, whose one step opens the gift's card at once and claims the oldest.
 * @returns The line, its step Open
 */
export const GiftLine: React.FC = () => {
  const count = usePlayer((state) => state.gifts.length);
  const start = useGiftReveal((state) => state.start);
  const copy = giftCopy(count);

  return (
    <Message
      title={copy.title}
      tone="news"
      variant="note"
      action={
        <button type="button" onClick={start} className="lnk tap relative text-ui">
          Open
        </button>
      }
    >
      {copy.body}
    </Message>
  );
};
