import React from 'react';

import { ButtonLink } from './Button';
import { CatStand } from './CatPerch';
import { CatSprite } from './CatSprite';
import { PageLayout } from './PageLayout';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

/**
 * The missing page, for a broken or old link, under a header that keeps every real page one click away.
 * @returns The page, with the worn cat, or Miso before the first cat, walking along a hairline
 */
export const NotFound: React.FC = () => {
  const cat = usePlayer((state) => state.worn) ?? 'miso';
  const scale = usePerchScale();

  return (
    <PageLayout title="Page not found" phoneBar="brand">
      <PageState
        art={
          <CatStand width="min(480px, 100%)">
            <CatSprite id={cat} pose="walk" scale={scale} />
          </CatStand>
        }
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
