import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './App';
import { Broken } from './components/common/Broken';
import { ErrorBoundary } from './components/common/ErrorBoundary';

import { guardHeldKeys } from './lib/heldKeys';
import { watchDoubleTaps } from './lib/secondPress';

import './index.css';

guardHeldKeys();
watchDoubleTaps();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary
      fallback={
        <main className="mx-auto flex min-h-dvh w-col flex-col">
          <Broken />
        </main>
      }
    >
      <BrowserRouter useTransitions={false}>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
