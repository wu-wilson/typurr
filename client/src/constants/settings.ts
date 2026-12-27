import type { DeviceSettings, Settings } from '../types/settings';

export const SETTING_DEFAULTS: Omit<Settings, 'defaultTest'> = {
  quickRestart: 'tab',
  caret: 'line',
  timeLeft: 'number',
  liveSpeed: false,
  textSize: 'm',
};

export const DEVICE_SETTING_DEFAULTS: DeviceSettings = { reduceMotion: 'device', sound: true };
