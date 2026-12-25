import React from 'react';

import { NoticeCard } from './NoticeCard';

import { usePageMessage } from '../../hooks/usePageMessage';

interface NoticesProps {
  /** The space around the message while one shows, as where it sits needs. Top of the page by default. */
  spacing?: string;
  /** Whether it may offer Sign in. A page that already shows Continue with Google turns it off. */
  signInStep?: boolean;
}

/**
 * What a page has to say: a line the data layer raised, tests to save, or gifts waiting.
 * @param props - The space around it and whether Sign in may be its step
 * @returns The message as a card, in a live region that stays mounted
 */
export const Notices: React.FC<NoticesProps> = ({ spacing = 'pb-2 pt-4 md:pt-6', signInStep = true }) => (
  <NoticeCard message={usePageMessage(signInStep)} className={spacing} />
);
