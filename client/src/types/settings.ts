import type { Mode } from './test';

/** Every setting a player can choose. Only the choices actually made are stored. */
export interface Settings {
  defaultTest: { mode: Mode; length: number };
  quickRestart: 'tab' | 'off';
  caret: 'line' | 'block' | 'under';
  timeLeft: 'number' | 'bar' | 'off';
  liveSpeed: boolean;
  textSize: 's' | 'm' | 'l';
}

/** Reduce motion stays on the device and never follows an account. */
export type ReduceMotion = 'device' | 'on' | 'off';
