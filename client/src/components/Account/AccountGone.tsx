import React from 'react';

import { ButtonLink } from '../common/Button';
import { PageLayout } from '../common/PageLayout';
import { PageState } from '../common/PageState';
import { BoxRow } from '../Onboarding/BoxRow';

import { STARTER_BOXES } from '../../constants/economy';

/**
 * The account deleted page, laid out like Not found: three boxes waiting on a hairline, a warm last line and one way back.
 * @returns The page
 */
export const AccountGone: React.FC = () => (
  <PageLayout title="Account deleted" phoneBar="brand">
    <PageState
      art={<BoxRow count={STARTER_BOXES} />}
      title="Your account is gone"
      swapsIn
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
