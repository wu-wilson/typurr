import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

import { choicesOf } from '../lib/settings';

import { DEVICE_SETTING_DEFAULTS, SETTING_DEFAULTS } from '../constants/settings';

import type { PlayerState } from '../types/player';
import type { DeviceSettings, Settings, SettingsPatch } from '../types/settings';

type SettingKey = keyof Settings | keyof DeviceSettings;

export type SettingGroup = 'test' | 'look';

export type SettingStatus = 'idle' | 'saved' | 'fading' | 'failed';

const GROUP_KEYS: Record<SettingGroup, SettingKey[]> = {
  test: ['defaultTest', 'quickRestart', 'caret', 'timeLeft', 'liveSpeed', 'textSize'],
  look: ['reduceMotion', 'sound'],
};

const SAVED_MS = 2000;
const FADE_MS = 200;

const isGroup = (at: string): at is SettingGroup => at in GROUP_KEYS;

function choicesAt({ chosenSettings }: PlayerState, at: string): string {
  const keys: string[] = isGroup(at) ? GROUP_KEYS[at] : [at];
  return choicesOf(Object.fromEntries(Object.entries(chosenSettings).filter(([key]) => keys.includes(key))));
}

const isOnDevice = (key: SettingKey): key is keyof DeviceSettings => key in DEVICE_SETTING_DEFAULTS;

export interface SettingsEditor {
  reset: SettingGroup | null;
  failed: string | null;
  statusOf: (key: SettingKey) => SettingStatus;
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setOnDevice: <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) => void;
  resetGroup: (group: SettingGroup) => void;
  undo: () => void;
  changed: (group: SettingGroup) => boolean;
}

export function useSettingsEditor(): SettingsEditor {
  const chosen = usePlayer((state) => state.chosenSettings);
  const device = usePlayer(useShallow(({ reduceMotion, sound }): DeviceSettings => ({ reduceMotion, sound })));
  const { setSettings, setDeviceSetting } = usePlayer.getState();
  const { failed, send } = useChangeLine(undefined, choicesAt);
  const [saved, setSaved] = useState<{ key: SettingKey; fading: boolean } | null>(null);
  const [reset, setReset] = useState<{ group: SettingGroup; restore: () => void } | null>(null);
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
    void send(key, () => setSettings({ [key]: value })).then((ok) => {
      if (ok && usePlayer.getState().chosenSettings[key] === value) mark(key);
    });
  };

  const setOnDevice = <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]): void => {
    if (value === device[key]) return;
    setReset(null);
    setDeviceSetting(key, value);
    mark(key);
  };

  const setGroup = (group: SettingGroup, onDevice: DeviceSettings, inAccount: Partial<Settings>): void => {
    GROUP_KEYS[group].filter(isOnDevice).forEach((key) => setDeviceSetting(key, onDevice[key]));
    const accountKeys = GROUP_KEYS[group].filter((key) => !isOnDevice(key));
    if (accountKeys.length === 0) return;
    const patch: SettingsPatch = Object.fromEntries(accountKeys.map((key) => [key, inAccount[key] ?? null]));
    void send(group, () => setSettings(patch));
  };

  const resetGroup = (group: SettingGroup): void => {
    setGroup(group, DEVICE_SETTING_DEFAULTS, {});
    unmark();
    setReset({ group, restore: () => setGroup(group, device, chosen) });
  };

  const undo = (): void => {
    reset?.restore();
    setReset(null);
  };

  const statusOf = (key: SettingKey): SettingStatus => {
    if (failed === key) return 'failed';
    if (saved?.key !== key) return 'idle';
    return saved.fading ? 'fading' : 'saved';
  };

  return { reset: reset?.group ?? null, failed, statusOf, set, setOnDevice, resetGroup, undo, changed };
}
