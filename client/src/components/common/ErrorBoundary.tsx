import React from 'react';
import { Link } from 'react-router';

import { Button } from './Button';
import { CatSprite } from './CatSprite';
import { PageLayout } from './PageLayout';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

/**
 * What a screen that broke shows, with the cat asleep through it.
 * @returns The broken page: honest words, what's safe, and the way around it
 */
const Broken: React.FC = () => {
  const cat = usePlayer((state) => state.worn) ?? 'miso';
  const scale = usePerchScale();

  // The page is the one message: no other lines, and no gift's Open, since the gift's card went down with the screens.
  return (
    <PageLayout title="Something broke" phoneBar="brand" notices={false}>
      <PageState
        art={<CatSprite id={cat} pose="nap" scale={scale} />}
        title="Something broke on our side"
        swapsIn
        actions={
          <>
            <Button size="lg" onClick={() => window.location.reload()}>
              Try again
            </Button>
            {/* In the app, since a fresh load at / opens the cafe on a phone with cats. The new location clears the failure. */}
            <Link to="/" className="lnk tap relative self-center">
              Keep typing
            </Link>
          </>
        }
      >
        Nothing you've saved is lost. Give it a moment.
      </PageState>
    </PageLayout>
  );
};

interface ErrorBoundaryState {
  /** The `resetKey` the state belongs to. */
  key: string;
  failed: boolean;
}

interface ErrorBoundaryProps {
  /** The screens to guard. */
  children: React.ReactNode;
  /** Clears a caught failure when it changes (the location key, new on every navigation), so following any link recovers. */
  resetKey: string;
}

/**
 * Shows a designed page, with the top bar, when a screen throws while rendering (a class, as React has no hook for it).
 * @param props - The screens to guard and the key that clears a failure
 * @returns The screens, or the broken page once one has thrown
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { key: this.props.resetKey, failed: false };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return props.resetKey === state.key ? null : { key: props.resetKey, failed: false };
  }

  render(): React.ReactNode {
    return this.state.failed ? <Broken /> : this.props.children;
  }
}
