import React, { useRef } from 'react';

import { ChallengeParts } from './ChallengeParts';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { LiveRegion } from '../common/LiveRegion';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';
import { PageLayout } from '../common/PageLayout';
import { TestInvite } from '../common/TestInvite';
import { Notices } from '../Notices/Notices';
import { SignInPage } from '../SignIn/SignInPage';

import { useChallengeLists } from '../../hooks/useChallengeLists';
import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';

const ChallengesPage: React.FC = () => {
  const { lists, error, retry } = useChallengeLists();
  const bodyRef = useRef<HTMLDivElement>(null);
  useRetryFocus(error !== null, bodyRef);

  let body: React.ReactNode = null;
  if (lists) {
    const none = Object.values(lists).every((list) => list.length === 0);
    body = none ? (
      <Card>
        <TestInvite title="No challenges yet" body="Take a test, then press Challenge a friend." button="Take a test" />
      </Card>
    ) : (
      <ChallengeParts lists={lists} />
    );
  } else if (!error) body = <LoadingLine>Getting your challenges</LoadingLine>;

  return (
    <PageLayout title="Challenges" className="pb-16 md:pt-8">
      <h1 className="hidden text-title md:block">Challenges</h1>
      <Notices />
      <div ref={bodyRef} tabIndex={-1} className="mt-5 focus:no-ring md:mt-6">
        {body}
        <LiveRegion>
          {error && (
            <Message
              title={error}
              action={
                <Button variant="secondary" size="sm" onClick={retry}>
                  Try again
                </Button>
              }
            >
              Every challenge is safe. This is just the page.
            </Message>
          )}
        </LiveRegion>
      </div>
    </PageLayout>
  );
};

export const ChallengesScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  return signedIn ? <ChallengesPage key={sub} /> : <SignInPage title="Challenges" line="Challenges live in your account. Sign in to see yours." />;
};
