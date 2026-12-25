import React from 'react';

import { RetryLine } from './RetryLine';
import { RarityLine } from '../common/RarityStars';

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
        <h2 ref={headingRef} tabIndex={-1} className="text-name focus:no-ring">
          {cat.name}
        </h2>
        <RarityLine rarity={cat.rarity}>{cat.coat}</RarityLine>
      </div>
      <p className="text-pretty text-body text-ink-2">{cat.bio}</p>
      <RetryLine title={pictureFailed ? `${cat.name}'s picture didn't load.` : null} onRetry={onRetryPicture}>
        Everything else works, including Wear this look.
      </RetryLine>
    </>
  );
};
