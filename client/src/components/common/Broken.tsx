import React from 'react';

import { Button } from './Button';
import { poseArt } from './CatSprite';
import { PageState } from './PageState';

import { hideBroken } from '../../lib/art';

export const Broken: React.FC = () => (
  <PageState
    art={<img src={poseArt('miso', 'nap')} alt="" draggable={false} onError={hideBroken} className="pixelated h-16 md:h-24" />}
    title="Something broke on our side"
    swapsIn
    actions={
      <>
        <Button size="lg" onClick={() => window.location.reload()}>
          Try again
        </Button>
        <a href="/" className="lnk tap relative self-center">
          Back to the start
        </a>
      </>
    }
  >
    Nothing you've saved is lost. Give it a moment.
  </PageState>
);
