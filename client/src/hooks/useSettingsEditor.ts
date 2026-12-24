import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

import { DEVICE_SETTING_DEFAULTS, SETTING_DEFAULTS } from '../constants/settings';

import type { PlayerState } from '../types/player';
import type { DeviceSettings, Settings } from '../types/settings';

/** A setting a row changes: one of the player's, or one that stays on the device. */
export type SettingKey = keyof Settings | keyof DeviceSettings;

/** The settings groups that get a Reset link. */
export type SettingGroup = 'test' | 'look';

/** Each group's settings. */
const GROUP_KEYS: Record<SettingGroup, SettingKey[]> = {
  test: ['defaultTest', 'quickRestart', 'caret', 'timeLeft', 'liveSpeed', 'textSize'],
  look: ['reduceMotion', 'sound'],
};

/** How long (ms) Saved shows under a setting's name, and how long its fade takes at the end, as `.fade` does. */
const SAVED_MS = 2000;
const FADE_MS = 200;

/**
 * Reads the player's choices as one string in key order, which a line about them holds to.
 * @param state - The player
 * @returns The choices, which a change from another device alters, taking down a line that's no longer true
 */
function choicesOf(state: PlayerState): string {
  return JSON.stringify(Object.entries(state.chosenSettings).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * Tells a setting that stays on the device from one of the player's.
 * @param key - The setting
 * @returns True for one that stays on the device
 */
const isOnDevice = (key: SettingKey): key is keyof DeviceSettings => key in DEVICE_SETTING_DEFAULTS;

/** What Settings' rows and sections share: the Saved note, Reset with Undo, and where a change didn't save. */
export interface SettingsEditor {
  /** The setting just saved, while its Saved shows, and whether it's fading. */
  saved: { key: SettingKey; fading: boolean } | null;
  /** The group just reset, with a way to put back what it held. */
  reset: { group: SettingGroup; restore: () => void } | null;
  /** The setting key, or the group after Reset or Undo, whose change didn't save and is back as it was. */
  failed: string | null;
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setOnDevice: <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) => void;
  resetGroup: (group: SettingGroup) => void;
  undo: () => void;
  /** Whether anything in a group differs from how it started. */
  changed: (group: SettingGroup) => boolean;
}

/**
 * Settings' shared state: every control saves itself and then shows Saved, and Reset offers Undo.
 * @returns The editor the rows and sections read
 */
export function useSettingsEditor(): SettingsEditor {
  const chosen = usePlayer((state) => state.chosenSettings);
  const device = usePlayer(useShallow(({ reduceMotion, sound }): DeviceSettings => ({ reduceMotion, sound })));
  const { setSetting, setDeviceSetting } = usePlayer.getState();
  // A change that didn't save is already back the way it was, and says so beside its control until another is sent or
  // the choices change from anywhere. One that stays on the device is never sent, so it leaves the line up.
  const { failed, send } = useChangeLine(undefined, choicesOf);
  const [saved, setSaved] = useState<SettingsEditor['saved']>(null);
  // Settings remounts for each account, so an Undo never outlives its account.
  const [reset, setReset] = useState<SettingsEditor['reset']>(null);
  const timers = useRef<number[]>([]);

  const differs = (key: SettingKey): boolean => {
    if (isOnDevice(key)) return device[key] !== DEVICE_SETTING_DEFAULTS[key];
    if (chosen[key] === undefined) return false;
    // Any default test picked counts, since what it starts as depends on the device.
    return key === 'defaultTest' || chosen[key] !== SETTING_DEFAULTS[key];
  };
  const changed = (group: SettingGroup): boolean => GROUP_KEYS[group].some(differs);
  // The first setting to go back, one changed since from another tab or device, or a change that didn't save, takes Undo
  // away with its line.
  if (reset && (changed(reset.group) || failed === reset.group)) setReset(null);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  /** Takes Saved down at once, with the timers that would bring it back to fade. */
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
    // Pressing the choice already showing changes nothing, so this device's default never becomes the account's choice.
    if (usePlayer.getState().settings[key] === value) return;
    setReset(null);
    void send(key, () => setSetting(key, value)).then((ok) => {
      // A Reset or a newer choice made meanwhile has taken its place, so it's no longer the one to call saved.
      if (ok && usePlayer.getState().chosenSettings[key] === value) mark(key);
    });
  };

  // One that stays on this device is saved as soon as it changes.
  const setOnDevice = <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]): void => {
    if (value === device[key]) return;
    setReset(null);
    setDeviceSetting(key, value);
    mark(key);
  };

  // Reset doesn't ask first. It offers Undo instead, which puts back what the group held.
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
