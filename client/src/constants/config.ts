/** Base URL of the Typurr API, baked in at Vite build time. */
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

/** How long (ms) a request or load the app waits on may take before it fails, so a stalled one never hangs. */
export const API_TIMEOUT_MS = 20_000;

/** How long (ms) a load runs before its loading line appears, so a fast load never flashes it. */
export const LOADING_DELAY_MS = 1000;

/** How long (ms) a live region stands ready before its line, since a screen reader reads only what comes to one. */
export const ANNOUNCE_DELAY_MS = 100;
