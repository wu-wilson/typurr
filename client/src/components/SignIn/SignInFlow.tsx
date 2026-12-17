import React from 'react';

import { useSignInFlow } from '../../hooks/useSignInFlow';

/**
 * Runs sign in from the shell, through the account menu, where Google's button and every sign in state live.
 * @returns Nothing, since it draws nothing
 */
export const SignInFlow: React.FC = () => {
  useSignInFlow();
  return null;
};
