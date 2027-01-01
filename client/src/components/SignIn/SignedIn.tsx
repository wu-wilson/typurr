import React from 'react';

import { SignInPage } from './SignInPage';

import { usePlayer } from '../../store/player';

interface SignedInProps {
  page: React.FC;
  title: string;
  line: string;
}

export const SignedIn: React.FC<SignedInProps> = ({ page: Page, title, line }) => {
  const sub = usePlayer((state) => state.sub);
  return sub === null ? <SignInPage title={title} line={line} /> : <Page key={sub} />;
};
