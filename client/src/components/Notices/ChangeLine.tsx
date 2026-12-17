import React from 'react';

import { CHANGE_FAILED } from './copy';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

interface ChangeLineProps {
  /** Whether the change made here didn't save. */
  failed: boolean;
  /** Places the line while it shows. */
  className: string;
}

/**
 * The line beside a control whose change the server didn't take, which is already back the way it was.
 * @param props - Whether the change failed, and where the line sits
 * @returns The line, in a live region that stays mounted, so it's announced as it appears
 */
export const ChangeLine: React.FC<ChangeLineProps> = ({ failed, className }) => (
  <LiveRegion>{failed && <Message title={CHANGE_FAILED} className={className} />}</LiveRegion>
);
