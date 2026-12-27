import React from 'react';

import { CHANGE_FAILED } from './copy';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

interface ChangeLineProps {
  failed: boolean;
  className: string;
}

export const ChangeLine: React.FC<ChangeLineProps> = ({ failed, className }) => (
  <LiveRegion>{failed && <Message title={CHANGE_FAILED} className={className} />}</LiveRegion>
);
