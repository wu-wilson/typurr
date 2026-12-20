import React from 'react';

import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { RarityStars } from '../common/RarityStars';

import { CAST_BY_ID } from '../../constants/cats';

interface CatInfoProps {
  id: string;
  /** The name, which takes focus while a Try again on the page tries again. */
  headingRef: React.Ref<HTMLHeadingElement>;
  /** The cat's picture didn't load, with a way to try again. */
  pictureFailed: boolean;
  onRetryPicture: () => void;
}

/**
 * Who a cat is: the name over its coat, rarity stars and rarity, then the bio, and a line if its picture didn't load.
 * @param props - The cat, the name's ref, whether its picture failed, and a way to load it again
 * @returns The cat's info
 */
export const CatInfo: React.FC<CatInfoProps> = ({ id, headingRef, pictureFailed, onRetryPicture }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;

  return (
    <>
      <div>
        {/* An h2 under the page's h1, the cafe's or a phone's top bar. */}
        <h2 ref={headingRef} tabIndex={-1} className="text-name focus:outline-none">
          {cat.name}
        </h2>
        <p className="flex flex-wrap items-center gap-x-5 text-small text-ink-3">
          {cat.coat}
          <RarityStars rarity={cat.rarity} word />
        </p>
      </div>
      <p className="text-body text-ink-2">{cat.bio}</p>
      <LiveRegion className="empty:-mt-3.5">
        {pictureFailed && (
          <Message title={`${cat.name}'s picture didn't load.`}>
            Everything else works, including Wear this look.{' '}
            <button type="button" className="lnk tap relative" onClick={onRetryPicture}>
              Try again
            </button>
          </Message>
        )}
      </LiveRegion>
    </>
  );
};
