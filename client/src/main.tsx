import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './App';

import { guardHeldKeys } from './lib/heldKeys';

import './index.css';

guardHeldKeys();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* A move draws at once, not as a transition, so signing out and its move to Type land in the same frame. */}
    <BrowserRouter useTransitions={false}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
