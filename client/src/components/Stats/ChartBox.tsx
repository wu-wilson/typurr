import React from 'react';

import { ButtonLink } from '../common/Button';

import type { TestKind } from '../../types/test';

interface ChartInviteProps {
  title: string;
  body: string;
  /** The one button's label. */
  button: string;
  /** The test the button starts, sent to Type in the route's state. Left out, Type keeps the test picked there. */
  test?: TestKind;
}

/**
 * The chart's place with nothing to draw yet, an invitation and not a zero.
 * @param props - What's missing, one line, and the button that fills it with the test it starts
 * @returns The empty chart, its button full width on a phone
 */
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
  /** Whether the load has taken a second, when it says what it's doing. */
  slow: boolean;
}

/**
 * The chart's place while the stats load, at its final size.
 * @param props - Whether the load has taken a second, when it says what it's doing, so a fast load never flashes it
 * @returns The loading chart
 */
export const ChartLoading: React.FC<ChartLoadingProps> = ({ slow }) => (
  <div className="flex h-[120px] items-center justify-center md:h-[236px]">
    <p role="status" className="text-small text-ink-3">
      {slow ? 'Counting your tests' : ''}
    </p>
  </div>
);
