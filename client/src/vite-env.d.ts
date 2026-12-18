/// <reference types="vite/client" />

/** A hash of `public/art`, which `vite.config.ts` bakes in so every art URL changes with the art. */
declare const __ART_VERSION__: string;

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
