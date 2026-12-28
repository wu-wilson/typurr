import { create } from 'zustand';

import { usePlayer } from './player';

import type { Mode, TestKind } from '../types/test';

interface TestState {
  picked: Pick<TestKind, 'mode' | 'length'> | null;
  punctuation: boolean;
  numbers: boolean;
  practiceLetters: readonly string[] | null;
  pickTest: (kind: TestKind, practiceLetters: readonly string[] | null) => void;
  pickLength: (mode: Mode, length: number) => void;
  setPunctuation: (on: boolean) => void;
  setNumbers: (on: boolean) => void;
  endPractice: () => void;
}

export const useTestOptions = create<TestState>((set) => ({
  picked: null,
  punctuation: false,
  numbers: false,
  practiceLetters: null,
  pickTest: ({ mode, length, punctuation, numbers }, practiceLetters) => set({ picked: { mode, length }, punctuation, numbers, practiceLetters }),
  pickLength: (mode, length) => set({ picked: { mode, length } }),
  setPunctuation: (punctuation) => set({ punctuation }),
  setNumbers: (numbers) => set({ numbers }),
  endPractice: () => set((state) => (state.practiceLetters ? { practiceLetters: null } : state)),
}));

usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) useTestOptions.getState().endPractice();
});
