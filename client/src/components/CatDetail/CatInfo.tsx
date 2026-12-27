import React from 'react';

import { RetryLine } from './RetryLine';
import { RarityLine } from '../common/RarityStars';

import { CAST_BY_ID } from '../../constants/cats';

interface CatInfoProps {
  id: string;
  headingRef: React.Ref<HTMLHeadingElement>;
  pictureFailed: boolean;
  onRetryPicture: () => void;
}

export const CatInfo: React.FC<CatInfoProps> = ({ id, headingRef, pictureFailed, onRetryPicture }) => {
  const cat = CAST_BY_ID.get(id);
  if (!cat) return null;

  return (
    <>
      <div>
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
