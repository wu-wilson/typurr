/// <reference types="vite/client" />

declare const __ART_VERSION__: string;

interface Navigator {
  readonly audioSession?: { type: string };
}

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}
