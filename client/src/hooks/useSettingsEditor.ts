import { useEffect, useRef, useState } from 'react';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

import type { PlayerState } from '../types/player';
import type { ReduceMotion, Settings } from '../types/settings';

/** A setting a row changes: one of the player's, or Reduce motion, which stays on the device. */
export type SettingKey = keyof Settings | 'reduceMotion';

/** The settings groups that get a Reset link. */
export type SettingGroup = 'test' | 'look';

/** Each group's settings. */
const GROUP_KEYS: Record<SettingGroup, SettingKey[]> = {
  test: ['defaultTest', 'quickRestart', 'caret', 'timeLeft', 'liveSpeed', 'textSize'],
  look: ['reduceMotion'],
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

/** What Settings' rows and sections share: the Saved note, Reset with Undo, and where a change didn't save. */
export interface SettingsEditor {
  /** The setting just saved, while its Saved shows, and whether it's fading. */
  saved: { key: SettingKey; fading: boolean } | null;
  /** The group just reset, with a way to put back what it held. */
  reset: { group: SettingGroup; restore: () => void } | null;
  /** The setting key, or the group after Reset or Undo, whose change didn't save and is back as it was. */
  failed: string | null;
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setMotion: (value: ReduceMotion) => void;
  resetGroup: (group: SettingGroup) => void;
  undo: () => void;
  /** Whether anything in a group differs from how it started. */
  changed: (group: SettingGroup) => boolean;
}

/** A group's Reset with its Undo. */
type GroupReset = NonNullable<SettingsEditor['reset']>;

/**
 * Settings' shared state: every control saves itself and shows Saved once the account has it, and Reset offers Undo.
 * @returns The editor the rows and sections read
 */
export function useSettingsEditor(): SettingsEditor {
  const chosen = usePlayer((state) => state.chosenSettings);
  const motion = usePlayer((state) => state.reduceMotion);
  const { setSetting, setReduceMotion } = usePlayer.getState();
  // A change that didn't save is already back the way it was, and says so beside its control until the choices change
  // again from anywhere.
  const { failed, send } = useChangeLine(undefined, choicesOf);
  const [saved, setSaved] = useState<SettingsEditor['saved']>(null);
  // Settings remounts for each account, so an Undo never outlives its account.
  const [reset, setReset] = useState<GroupReset | null>(null);
  const timers = useRef<number[]>([]);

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

  // Reduce motion stays on this device, so it's saved as soon as it changes.
  const setMotion = (value: ReduceMotion): void => {
    if (value === motion) return;
    setReset(null);
    setReduceMotion(value);
    mark('reduceMotion');
  };

  // Reset doesn't ask first. It offers Undo instead, which puts back what the group held.
  const resetGroup = (group: SettingGroup): void => {
    const restores: (() => void)[] = [];
    const made: GroupReset = { group, restore: () => restores.forEach((restore) => restore()) };
    for (const key of GROUP_KEYS[group]) {
      if (key === 'reduceMotion') {
        restores.push(() => setReduceMotion(motion));
        setReduceMotion('device');
        continue;
      }
      const value = chosen[key];
      if (value === undefined) continue;
      restores.push(() => void send(group, () => setSetting(key, value)));
      // The first to go back takes Undo away for the line saying so, while the rest are still on their way.
      void send(group, () => setSetting(key, null)).then((ok) => {
        if (!ok) setReset((current) => (current === made ? null : current));
      });
    }
    unmark();
    setReset(made);
  };

  const undo = (): void => {
    reset?.restore();
    setReset(null);
  };

  const changed = (group: SettingGroup): boolean => GROUP_KEYS[group].some((key) => (key === 'reduceMotion' ? motion !== 'device' : chosen[key] !== undefined));

  return { saved, reset, failed, set, setMotion, resetGroup, undo, changed };
}
