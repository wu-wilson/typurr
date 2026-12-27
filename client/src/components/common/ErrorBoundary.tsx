import React from 'react';
import { Link } from 'react-router';

import { Button } from './Button';
import { CatSprite } from './CatSprite';
import { PageLayout } from './PageLayout';
import { PageState } from './PageState';

import { usePerchScale } from '../../hooks/usePerchScale';
import { usePlayer } from '../../store/player';

const Broken: React.FC = () => {
  const cat = usePlayer((state) => state.worn) ?? 'miso';
  const scale = usePerchScale();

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
  key: string;
  failed: boolean;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey: string;
}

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
