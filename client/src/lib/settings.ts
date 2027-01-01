import { DESKTOP_QUERY } from '../constants/layout';
import { SETTING_DEFAULTS } from '../constants/settings';
import { DESKTOP_DEFAULT_TEST, PHONE_DEFAULT_TEST } from '../constants/typing';

import type { Settings, SettingsPatch } from '../types/settings';

export const desktop = window.matchMedia(DESKTOP_QUERY);

export function choicesOf(chosen: Partial<Settings>): string {
  return JSON.stringify(Object.entries(chosen).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function withDefaults(chosen: Partial<Settings>): Settings {
  return { ...SETTING_DEFAULTS, defaultTest: desktop.matches ? DESKTOP_DEFAULT_TEST : PHONE_DEFAULT_TEST, ...chosen };
}

export function withSettings(settings: Partial<Settings>, patch: SettingsPatch): Partial<Settings> {
  return Object.fromEntries(Object.entries({ ...settings, ...patch }).filter(([, value]) => value !== null));
}
