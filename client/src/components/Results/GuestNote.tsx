import React from 'react';

import { SignInStrip } from './SignInStrip';
import { KibbleIcon } from '../common/Kibble';

export const GuestNote: React.FC = () => (
  <SignInStrip opensBoxes icon={<KibbleIcon />}>
    <b className="font-medium text-ink">Your cats live in your account.</b> Sign in and the boxes open.
  </SignInStrip>
);
