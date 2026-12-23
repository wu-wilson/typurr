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

/** The settings that stay on the device and never follow an account. */
export interface DeviceSettings {
  /** On, off, or as the device asks. */
  reduceMotion: 'device' | 'on' | 'off';
  sound: boolean;
}
