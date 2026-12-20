import React, { useEffect, useRef } from 'react';

import { ButtonLink } from '../common/Button';
import { CatStand } from '../common/CatPerch';
import { PageLayout } from '../common/PageLayout';
import { PageState } from '../common/PageState';
import { BoxRow } from '../Onboarding/BoxRow';

import { STARTER_BOXES } from '../../constants/economy';

/**
 * The account deleted page, laid out like Not found: three boxes waiting on a hairline, a warm last line and one way back.
 * @returns The page
 */
export const AccountGone: React.FC = () => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The page swaps in with no route change, so focus moves to its heading, which reads it out.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <PageLayout title="Account deleted" phoneBar="brand">
      <PageState
        art={
          <CatStand width="min(480px, 100%)">
            <BoxRow count={STARTER_BOXES} />
          </CatStand>
        }
        title="Your account is gone"
        headingRef={headingRef}
        actions={
          <ButtonLink to="/" size="lg" replace>
            Back to typing
          </ButtonLink>
        }
      >
        Everything's deleted, for good. Three new cats are already waiting in boxes, if you ever want them.
      </PageState>
    </PageLayout>
  );
};
