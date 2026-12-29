import React from 'react';

import { ButtonLink } from '../common/Button';

import { useAfterDelay } from '../../hooks/useAfterDelay';

import { ANNOUNCE_DELAY_MS } from '../../constants/config';

import type { TestKind } from '../../types/test';

interface ChartInviteProps {
  title: string;
  body: string;
  button: string;
  test?: TestKind;
}

export const ChartInvite: React.FC<ChartInviteProps> = ({ title, body, button, test }) => (
  <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-8 text-center md:min-h-[260px]">
    <h2 className="text-balance text-section">{title}</h2>
    <p className="text-pretty text-body text-ink-3">{body}</p>
    <ButtonLink to="/" state={test ? { test } : undefined} size="lg" className="mt-2 max-md:w-full">
      {button}
    </ButtonLink>
  </div>
);

interface ChartLoadingProps {
  slow: boolean;
}

export const ChartLoading: React.FC<ChartLoadingProps> = ({ slow }) => {
  const readable = useAfterDelay(slow, ANNOUNCE_DELAY_MS);

  return (
    <div className="flex h-[120px] items-center justify-center md:h-[236px]">
      <p role="status" className="text-small text-ink-3">
        {readable ? 'Counting your tests' : ''}
      </p>
    </div>
  );
};
