import React from 'react';

import { NoticeCard } from './NoticeCard';

import { usePageMessage } from '../../hooks/usePageMessage';

interface NoticesProps {
  spacing?: string;
  signInStep?: boolean;
}

export const Notices: React.FC<NoticesProps> = ({ spacing = 'pt-4', signInStep = true }) => (
  <NoticeCard message={usePageMessage(signInStep)} className={spacing} />
);
