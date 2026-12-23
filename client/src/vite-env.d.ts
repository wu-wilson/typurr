/// <reference types="vite/client" />

/** A hash of `public/art`, which `vite.config.ts` bakes in so every art URL changes with the art. */
declare const __ART_VERSION__: string;

/** What kind of sound the page plays, which only Safari takes so far. */
interface Navigator {
  readonly audioSession?: { type: string };
}

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}
