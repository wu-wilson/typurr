import { useEffect } from 'react';
import { useMatch } from 'react-router';

import { usePlayer } from '../store/player';

import { CAST } from '../constants/cats';
import { BOX_COST } from '../constants/economy';

import boxShake from '../sounds/box-shake.m4a';
import giftCollect from '../sounds/gift-collect.m4a';
import giftOpen from '../sounds/gift-open.m4a';
import unlock from '../sounds/unlock.m4a';
import unlockLegendary from '../sounds/unlock-legendary.m4a';

/** Every sound's file. */
const FILES = { boxShake, giftCollect, giftOpen, unlock, unlockLegendary };

/** A sound asked for this long ago (ms) is dropped rather than played late. */
const LATE_MS = 150;

/** How long after its last sound (ms) the audio rests, longer than any sound lasts. */
const REST_MS = 5000;

/** How fast a stopped sound falls away (s), quick but without a click. */
const FALL_S = 0.02;

/** The sounds ready to play, by file. */
const clips = new Map<string, AudioBuffer>();
/** The sounds are in or on their way. */
let loaded = false;
/** The page's audio, from the first press that leads to a sound. */
let audio: AudioContext | null = null;
let restTimer = 0;

/**
 * Loads every sound, once.
 * @returns Resolves once they're in or one has failed, which leaves the rest to the next call
 */
async function load(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    // The page's own audio waits for a press, but this decodes without one.
    const decoder = new OfflineAudioContext(1, 1, 44_100);
    const missing = Object.values(FILES).filter((file) => !clips.has(file));
    await Promise.all(missing.map(async (file) => clips.set(file, await decoder.decodeAudioData(await (await fetch(file)).arrayBuffer()))));
  } catch {
    // Nothing waits on a sound, so one that didn't load is only silent.
    loaded = false;
  }
}

/**
 * Keeps the audio running until nothing has played for a while.
 * @param context - The page's audio
 * @returns Resolves once it runs, which may be only after the next press
 */
function keepAwake(context: AudioContext): Promise<void> {
  window.clearTimeout(restTimer);
  restTimer = window.setTimeout(() => void context.suspend(), REST_MS);
  return context.resume();
}

/** Starts the audio in a press that leads to a sound, since a browser lets it start only in one. */
export function wakeSounds(): void {
  if (!usePlayer.getState().sound) return;
  void load();
  // Ambient sound follows an iPhone's silent switch and leaves the player's music on.
  if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  try {
    audio ??= new AudioContext();
  } catch {
    // A browser with no audio to give, as in Safari's Lockdown Mode, stays silent, and what was pressed goes on.
    return;
  }
  // One that still refuses stays silent too.
  keepAwake(audio).catch(() => undefined);
}

/**
 * Plays a sound now, or not at all when Sound is off or it isn't ready.
 * @param sound - Which sound
 * @param options - Its volume and its speed, which bends its pitch, each 1 as recorded
 * @returns Fades it out
 */
export function playSound(sound: keyof typeof FILES, { volume = 1, speed = 1 } = {}): () => void {
  const clip = clips.get(FILES[sound]);
  if (!audio || !clip || !usePlayer.getState().sound) return () => undefined;
  const context = audio;
  const source = new AudioBufferSourceNode(context, { buffer: clip, playbackRate: speed });
  const gain = new GainNode(context, { gain: volume });
  source.connect(gain).connect(context.destination);
  const asked = performance.now();
  keepAwake(context).then(
    () => {
      if (performance.now() - asked < LATE_MS) source.start();
    },
    () => undefined,
  );
  return () => gain.gain.setTargetAtTime(0, context.currentTime, FALL_S);
}

/** Loads the sounds while a gift, a starter box or the shop's box can open. Call once, from the app shell. */
export function useSounds(): void {
  // As the routes match it, so `/shop/` counts too.
  const inShop = useMatch('/shop') !== null;
  const near = usePlayer((state) => {
    const shopBox = inShop && state.kibble >= BOX_COST && state.cats.length < CAST.length;
    return state.sound && state.auth === 'signedIn' && (shopBox || state.startersLeft > 0 || state.gifts.length > 0);
  });

  useEffect(() => {
    if (near) void load();
  }, [near]);
}
