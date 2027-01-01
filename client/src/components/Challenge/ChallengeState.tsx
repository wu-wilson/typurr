import React from 'react';

import { ChallengeResult } from './ChallengeResult';
import { FriendName } from './FriendName';
import { Button, ButtonLink } from '../common/Button';
import { CatSprite } from '../common/CatSprite';
import { LoadingLine } from '../common/LoadingLine';
import { NotFound } from '../common/NotFound';
import { PageLayout } from '../common/PageLayout';
import { PageState } from '../common/PageState';
import { SignInPage } from '../SignIn/SignInPage';

import { useIsNews, useMarkSeen } from '../../hooks/useChallengeNews';
import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

import type { ChallengeLoad } from '../../hooks/useChallenge';
import type { CatPose } from '../common/CatSprite';

interface ChallengeMessageProps {
  title: string;
  catId?: string | null;
  pose?: CatPose;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const START_A_TEST = (
  <ButtonLink to="/" size="lg">
    Start a test
  </ButtonLink>
);

const ChallengeMessage: React.FC<ChallengeMessageProps> = ({ title, catId = null, pose = 'walk', action = START_A_TEST, children }) => {
  const worn = usePlayer((state) => state.worn);
  const scale = usePerchScale();

  return (
    <PageLayout title="Challenge" phoneBar="brand" showNotices>
      <PageState art={<CatSprite id={catId ?? worn ?? 'miso'} pose={pose} scale={scale} />} title={title} swapsIn actions={action}>
        {children}
      </PageState>
    </PageLayout>
  );
};

interface ChallengeStateProps {
  id: string;
  load: ChallengeLoad;
  onRetry: () => void;
}

export const ChallengeState: React.FC<ChallengeStateProps> = ({ id, load, onRetry }) => {
  const challenge = load.status === 'loaded' ? load.challenge : null;
  const settled = load.status === 'notFound' || (challenge !== null && challenge.status !== 'waiting');
  const toldHere = useIsNews(id) && settled;
  const unseen = challenge?.status === 'done' && challenge.unseen;
  useMarkSeen(toldHere || unseen ? id : null);

  if (load.status === 'notFound') return <NotFound />;
  if (load.status === 'signIn') return <SignInPage title="Challenge" line="This challenge was sent to an account. Sign in to type it." />;
  if (load.status === 'failed') {
    const retry = (
      <Button size="lg" aria-disabled={load.retrying} onClick={onRetry}>
        {load.retrying ? 'Trying again' : 'Try again'}
      </Button>
    );
    return (
      <ChallengeMessage title="This challenge didn't load" pose="nap" action={retry}>
        {load.error}
      </ChallengeMessage>
    );
  }
  if (challenge?.status === 'done') return <ChallengeResult challenge={challenge} />;
  if (challenge?.status === 'waiting') {
    return <ChallengeMessage title="Your challenge is waiting">Nobody has typed it yet.</ChallengeMessage>;
  }
  if (challenge?.status === 'taken') {
    return (
      <ChallengeMessage title="Someone got here first" catId={challenge.catId}>
        <FriendName name={challenge.name} />'s challenge only works once.
      </ChallengeMessage>
    );
  }
  if (challenge?.status === 'expired') {
    return (
      <ChallengeMessage title="This challenge ran out" catId={challenge.catId}>
        They last a week.
      </ChallengeMessage>
    );
  }
  return (
    <PageLayout title="Challenge" phoneBar="brand">
      <LoadingLine className="flex flex-1 items-center justify-center pb-12">Getting the challenge ready</LoadingLine>
    </PageLayout>
  );
};
