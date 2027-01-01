import React from 'react';

import { ButtonLink } from './Button';

import type { TestKind } from '../../types/test';

interface TestInviteProps {
  title: string;
  body: string;
  button: string;
  test?: TestKind;
}

export const TestInvite: React.FC<TestInviteProps> = ({ title, body, button, test }) => (
  <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-8 text-center md:min-h-[260px]">
    <h2 className="text-balance text-section">{title}</h2>
    <p className="text-pretty text-body text-ink-3">{body}</p>
    <ButtonLink to="/" state={test ? { test } : undefined} size="lg" className="mt-2 max-md:w-full">
      {button}
    </ButtonLink>
  </div>
);
