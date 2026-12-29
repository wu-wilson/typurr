import React from 'react';

import { ButtonLink } from '../common/Button';
import { PageLayout } from '../common/PageLayout';
import { PageState } from '../common/PageState';
import { BoxRow } from '../Onboarding/BoxRow';

import { STARTER_BOXES } from '../../constants/economy';

export const AccountGone: React.FC = () => (
  <PageLayout title="Account deleted" phoneBar="brand" showNotices>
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
