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

const FILES = { boxShake, giftCollect, giftOpen, unlock, unlockLegendary };

const LATE_MS = 150;

const REST_AFTER_MS = 5000;

const FADE_OUT_S = 0.02;

const clips = new Map<string, AudioBuffer>();
let loadStarted = false;
let audio: AudioContext | null = null;
let restTimer = 0;

async function load(): Promise<void> {
  if (loadStarted) return;
  loadStarted = true;
  try {
    const decoder = new OfflineAudioContext(1, 1, 44_100);
    const missing = Object.values(FILES).filter((file) => !clips.has(file));
    await Promise.all(missing.map(async (file) => clips.set(file, await decoder.decodeAudioData(await (await fetch(file)).arrayBuffer()))));
  } catch {
    loadStarted = false;
  }
}

function keepAwake(context: AudioContext): Promise<void> {
  window.clearTimeout(restTimer);
  restTimer = window.setTimeout(() => void context.suspend(), REST_AFTER_MS);
  return context.resume();
}

const staySilent = (): void => undefined;

function followSilentSwitch(): void {
  if (navigator.audioSession) navigator.audioSession.type = 'ambient';
}

function audioIfAllowed(): AudioContext | null {
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}

export function wakeSounds(): void {
  if (!usePlayer.getState().sound) return;
  void load();
  followSilentSwitch();
  audio ??= audioIfAllowed();
  if (!audio) return;
  keepAwake(audio).catch(staySilent);
}

export function playSound(sound: keyof typeof FILES, { volume = 1, speed = 1 } = {}): () => void {
  const clip = clips.get(FILES[sound]);
  if (!audio || !clip || !usePlayer.getState().sound) return staySilent;
  const context = audio;
  const source = new AudioBufferSourceNode(context, { buffer: clip, playbackRate: speed });
  const gain = new GainNode(context, { gain: volume });
  source.connect(gain).connect(context.destination);
  const asked = performance.now();
  keepAwake(context).then(
    () => {
      const onTime = performance.now() - asked < LATE_MS;
      if (onTime) source.start();
    },
    staySilent,
  );
  return () => gain.gain.setTargetAtTime(0, context.currentTime, FADE_OUT_S);
}

export function useSounds(): void {
  const inShop = useMatch('/shop') !== null;
  const near = usePlayer((state) => {
    const shopBox = inShop && state.kibble >= BOX_COST && state.cats.length < CAST.length;
    return state.sound && state.auth === 'signedIn' && (shopBox || state.startersLeft > 0 || state.gifts.length > 0);
  });

  useEffect(() => {
    if (near) void load();
  }, [near]);
}
