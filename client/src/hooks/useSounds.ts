import { useEffect } from 'react';
import { useMatch } from 'react-router';

import { useDevice } from '../store/device';
import { usePlayer } from '../store/player';

import { CAST } from '../constants/cats';
import { API_TIMEOUT_MS } from '../constants/config';
import { BOX_COST } from '../constants/economy';

import boxShake from '../sounds/box-shake.m4a';
import giftCollect from '../sounds/gift-collect.m4a';
import giftOpen from '../sounds/gift-open.m4a';
import unlock from '../sounds/unlock.m4a';
import unlockLegendary from '../sounds/unlock-legendary.m4a';

const FILES = { boxShake, giftCollect, giftOpen, unlock, unlockLegendary };

const LATE_MS = 150;

const REST_MS = 5000;

const FALL_S = 0.02;

const clips = new Map<string, AudioBuffer>();
let loadStarted = false;
let audio: AudioContext | null = null;
let restTimer = 0;

async function loadClip(file: string, decoder: OfflineAudioContext): Promise<void> {
  const response = await fetch(file, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
  clips.set(file, await decoder.decodeAudioData(await response.arrayBuffer()));
}

async function load(): Promise<void> {
  if (loadStarted) return;
  loadStarted = true;
  try {
    const decoder = new OfflineAudioContext(1, 1, 44_100);
    const missing = Object.values(FILES).filter((file) => !clips.has(file));
    await Promise.all(missing.map((file) => loadClip(file, decoder)));
  } catch {
    loadStarted = false;
  }
}

function keepAwake(context: AudioContext): Promise<void> {
  window.clearTimeout(restTimer);
  restTimer = window.setTimeout(() => void context.suspend(), REST_MS);
  return context.resume();
}

export function wakeSounds(): void {
  if (!useDevice.getState().sound) return;
  void load();
  if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  try {
    audio ??= new AudioContext();
  } catch {
    return;
  }
  keepAwake(audio).catch(() => undefined);
}

export function playSound(sound: keyof typeof FILES, { volume = 1, speed = 1 } = {}): () => void {
  const clip = clips.get(FILES[sound]);
  if (!audio || !clip || !useDevice.getState().sound) return () => undefined;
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

export function useSounds(): void {
  const inShop = useMatch('/shop') !== null;
  const sound = useDevice((state) => state.sound);
  const near = usePlayer((state) => {
    const shopBox = inShop && state.kibble >= BOX_COST && state.cats.length < CAST.length;
    return sound && state.auth === 'signedIn' && (shopBox || state.startersLeft > 0 || state.gifts.length > 0);
  });

  useEffect(() => {
    if (near) void load();
  }, [near]);
}
