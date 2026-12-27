import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

import { DEVICE_SETTING_DEFAULTS, SETTING_DEFAULTS } from '../constants/settings';

import type { PlayerState } from '../types/player';
import type { DeviceSettings, Settings } from '../types/settings';

export type SettingKey = keyof Settings | keyof DeviceSettings;

export type SettingGroup = 'test' | 'look';

const GROUP_KEYS: Record<SettingGroup, SettingKey[]> = {
  test: ['defaultTest', 'quickRestart', 'caret', 'timeLeft', 'liveSpeed', 'textSize'],
  look: ['reduceMotion', 'sound'],
};

const SAVED_MS = 2000;
const FADE_MS = 200;

function choicesOf(state: PlayerState): string {
  return JSON.stringify(Object.entries(state.chosenSettings).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const isOnDevice = (key: SettingKey): key is keyof DeviceSettings => key in DEVICE_SETTING_DEFAULTS;

export interface SettingsEditor {
  saved: { key: SettingKey; fading: boolean } | null;
  reset: { group: SettingGroup; restore: () => void } | null;
  failed: string | null;
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setOnDevice: <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) => void;
  resetGroup: (group: SettingGroup) => void;
  undo: () => void;
  changed: (group: SettingGroup) => boolean;
}

export function useSettingsEditor(): SettingsEditor {
  const chosen = usePlayer((state) => state.chosenSettings);
  const device = usePlayer(useShallow(({ reduceMotion, sound }): DeviceSettings => ({ reduceMotion, sound })));
  const { setSetting, setDeviceSetting } = usePlayer.getState();
  const { failed, send } = useChangeLine(undefined, choicesOf);
  const [saved, setSaved] = useState<SettingsEditor['saved']>(null);
  const [reset, setReset] = useState<SettingsEditor['reset']>(null);
  const timers = useRef<number[]>([]);

  const differs = (key: SettingKey): boolean => {
    if (isOnDevice(key)) return device[key] !== DEVICE_SETTING_DEFAULTS[key];
    if (chosen[key] === undefined) return false;
    return key === 'defaultTest' || chosen[key] !== SETTING_DEFAULTS[key];
  };
  const changed = (group: SettingGroup): boolean => GROUP_KEYS[group].some(differs);
  if (reset && (changed(reset.group) || failed === reset.group)) setReset(null);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const unmark = (): void => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    setSaved(null);
  };

  const mark = (key: SettingKey): void => {
    unmark();
    setSaved({ key, fading: false });
    timers.current = [
      window.setTimeout(() => setSaved({ key, fading: true }), SAVED_MS - FADE_MS),
      window.setTimeout(() => setSaved(null), SAVED_MS),
    ];
  };

  const set = <K extends keyof Settings>(key: K, value: Settings[K]): void => {
    if (usePlayer.getState().settings[key] === value) return;
    setReset(null);
    void send(key, () => setSetting(key, value)).then((ok) => {
      if (ok && usePlayer.getState().chosenSettings[key] === value) mark(key);
    });
  };

  const setOnDevice = <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]): void => {
    if (value === device[key]) return;
    setReset(null);
    setDeviceSetting(key, value);
    mark(key);
  };

  const resetGroup = (group: SettingGroup): void => {
    const restores: (() => void)[] = [];
    for (const key of GROUP_KEYS[group].filter(differs)) {
      if (isOnDevice(key)) {
        restores.push(() => setDeviceSetting(key, device[key]));
        setDeviceSetting(key, DEVICE_SETTING_DEFAULTS[key]);
        continue;
      }
      restores.push(() => void send(group, () => setSetting(key, chosen[key] ?? null)));
      void send(group, () => setSetting(key, null));
    }
    unmark();
    setReset({ group, restore: () => restores.forEach((restore) => restore()) });
  };

  const undo = (): void => {
    reset?.restore();
    setReset(null);
  };

  return { saved, reset, failed, set, setOnDevice, resetGroup, undo, changed };
}
