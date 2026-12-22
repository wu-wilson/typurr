import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/** This folder, where the `.env` files live. */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

/** The art the app serves from `/art/`. */
const ART = `${ROOT}public/art`;

/**
 * A short hash of every file in the art, which every art URL carries, so a changed file gets a new URL.
 * @returns Ten hex digits
 */
function artVersion(): string {
  const hash = createHash('sha256');
  const files = readdirSync(ART, { recursive: true, encoding: 'utf8' }).filter((path) => statSync(`${ART}/${path}`).isFile());
  for (const path of files.sort()) hash.update(path).update(readFileSync(`${ART}/${path}`));
  return hash.digest('hex').slice(0, 10);
}

export default defineConfig(({ command, mode }) => {
  // A production build would otherwise bake in the API on localhost.
  if (command === 'build' && mode === 'production' && !loadEnv(mode, ROOT, 'VITE_').VITE_API_URL) {
    throw new Error('A production build needs VITE_API_URL. Set it in the environment or client/.env.');
  }
  return {
    plugins: [react(), tailwindcss()],
    define: { __ART_VERSION__: JSON.stringify(artVersion()) },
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
      // The API's allowlist names this port, and sign in's window lands back on it, so never drift to another.
      strictPort: true,
    },
  };
});
