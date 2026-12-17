import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/** Variables a production build bakes in, which have only local defaults, so leaving one out fails the build. */
const PRODUCTION_ENV = ['VITE_API_URL', 'VITE_GOOGLE_CLIENT_ID'] as const;

/** This folder, where the `.env` files live. */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ command, mode }) => {
  // A production build would otherwise bake in the API on localhost, or no sign in at all.
  if (command === 'build' && mode === 'production') {
    const env = loadEnv(mode, ROOT, 'VITE_');
    for (const name of PRODUCTION_ENV) {
      if (!env[name]) throw new Error(`A production build needs ${name}. Set it in the environment or client/.env.`);
    }
  }
  return {
    plugins: [react()],
    build: {
      rolldownOptions: {
        output: {
          // React and the router change far less often than the app, so they get a chunk of their own that stays cached
          // across deploys.
          codeSplitting: { groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ }] },
        },
      },
    },
    server: {
      port: 5173,
      // The Google origin and the API's CORS allowlist both name this port, so never drift to another.
      strictPort: true,
    },
  };
});
