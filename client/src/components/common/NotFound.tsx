import React from 'react';

import { ButtonLink } from './Button';
import { CatSprite } from './CatSprite';
import { PageLayout } from './PageLayout';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

export const NotFound: React.FC = () => {
  const cat = usePlayer((state) => state.worn) ?? 'miso';
  const scale = usePerchScale();

  return (
    <PageLayout title="Page not found" phoneBar="brand" showNotices>
      <PageState
        art={<CatSprite id={cat} pose="walk" scale={scale} />}
        title="This page wandered off (cats do that)"
        actions={
          <ButtonLink to="/" size="lg">
            Back to typing
          </ButtonLink>
        }
      >
        Everything else is right where you left it.
      </PageState>
    </PageLayout>
  );
};
