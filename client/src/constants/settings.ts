import type { Settings } from '../types/settings';

/** Every setting's default, apart from the default test, which comes from the device (`PHONE_DEFAULT_TEST`, `DESKTOP_DEFAULT_TEST`). */
export const SETTING_DEFAULTS: Omit<Settings, 'defaultTest'> = {
  quickRestart: 'tab',
  caret: 'line',
  timeLeft: 'number',
  liveSpeed: false,
  textSize: 'm',
};
