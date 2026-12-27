import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

import type { Plugin } from 'vite';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const ART = `${ROOT}public/art`;
const RARELY_CHANGING_PACKAGES = /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/;

function artVersion(): string {
  const hash = createHash('sha256');
  const files = readdirSync(ART, { recursive: true, encoding: 'utf8' }).filter((path) => statSync(`${ART}/${path}`).isFile());
  for (const path of files.sort()) hash.update(path).update(readFileSync(`${ART}/${path}`));
  return hash.digest('hex').slice(0, 10);
}

function preconnect(href: string): Plugin {
  const attrs = { rel: 'preconnect', href, crossorigin: 'use-credentials' };
  return { name: 'preconnect', transformIndexHtml: () => [{ tag: 'link', attrs, injectTo: 'head' }] };
}

export default defineConfig(({ command, mode }) => {
  const api = loadEnv(mode, ROOT, 'VITE_').VITE_API_URL;
  if (command === 'build' && mode === 'production' && !api) {
    throw new Error('A production build needs VITE_API_URL. Set it in the environment or client/.env.');
  }
  return {
    plugins: [react(), tailwindcss(), api ? preconnect(api) : null],
    define: { __ART_VERSION__: JSON.stringify(artVersion()) },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: { groups: [{ name: 'react', test: RARELY_CHANGING_PACKAGES }] },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
    },
  };
});
