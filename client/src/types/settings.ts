import type { Mode } from './test';

export interface Settings {
  defaultTest: { mode: Mode; length: number };
  quickRestart: 'tab' | 'off';
  caret: 'line' | 'block' | 'under';
  timeLeft: 'number' | 'bar' | 'off';
  liveSpeed: boolean;
  textSize: 's' | 'm' | 'l';
}

export type SettingsPatch = { [K in keyof Settings]?: Settings[K] | null };

export interface DeviceSettings {
  reduceMotion: 'device' | 'on' | 'off';
  sound: boolean;
}
