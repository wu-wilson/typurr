import React from 'react';

import { NoticeCard } from './NoticeCard';

import { usePageMessage } from '../../hooks/usePageMessage';

interface NoticesProps {
  spacing?: string;
  signInStep?: boolean;
  toldId?: string | null;
}

export const Notices: React.FC<NoticesProps> = ({ spacing = 'pt-4', signInStep = true, toldId }) => (
  <NoticeCard message={usePageMessage(signInStep, undefined, toldId)} className={spacing} />
);
