import React, { memo } from 'react';

import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

import { useWearLine } from '../../hooks/useWear';

import { CAST_BY_ID } from '../../constants/cats';

/**
 * The line about a changed look, memoized so a keystroke redraws only what typing changes.
 * @returns The line in a live region, or the empty region
 */
const WearLineView: React.FC = () => {
  const line = useWearLine((state) => state.line);
  const cat = line && CAST_BY_ID.get(line.cat)?.name;
  const previous = line && CAST_BY_ID.get(line.previous)?.name;

  return (
    <LiveRegion>
      {cat && previous && (
        <Message variant="note" tone="news" title={`Wearing ${cat}.`}>
          {previous} is napping in the cafe.
        </Message>
      )}
    </LiveRegion>
  );
};

/**
 * The line the test shows once after the look changed, above the shelf: who's worn now and where the last cat went.
 * @returns The line in a live region until the test's first keystroke clears it, or the empty region
 */
export const WearLine = memo(WearLineView);
