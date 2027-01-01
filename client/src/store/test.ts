import { create } from 'zustand';

import { usePlayer } from './player';

import type { Rematch } from '../types/challenge';
import type { Mode, TestKind, TestLength } from '../types/test';

interface TestState {
  picked: TestLength | null;
  punctuation: boolean;
  numbers: boolean;
  practiceLetters: readonly string[] | null;
  rematch: Rematch | null;
  pickTest: (kind: TestKind, practiceLetters: readonly string[] | null) => void;
  pickLength: (mode: Mode, length: number) => void;
  setPunctuation: (on: boolean) => void;
  setNumbers: (on: boolean) => void;
  endPractice: () => void;
  startRematch: (rematch: Rematch) => void;
  endRematch: () => void;
}

export const useTestOptions = create<TestState>((set) => ({
  picked: null,
  punctuation: false,
  numbers: false,
  practiceLetters: null,
  rematch: null,
  pickTest: ({ mode, length, punctuation, numbers }, practiceLetters) => set({ picked: { mode, length }, punctuation, numbers, practiceLetters, rematch: null }),
  pickLength: (mode, length) => set({ picked: { mode, length } }),
  setPunctuation: (punctuation) => set({ punctuation }),
  setNumbers: (numbers) => set({ numbers }),
  endPractice: () => set((state) => (state.practiceLetters ? { practiceLetters: null } : state)),
  startRematch: (rematch) => set({ rematch, practiceLetters: null }),
  endRematch: () => set((state) => (state.rematch ? { rematch: null } : state)),
}));

usePlayer.subscribe((state, before) => {
  const { rematch, endPractice, endRematch } = useTestOptions.getState();
  const switched = state.sub !== before.sub;
  const maybeDeleted = switched && before.deleteUnanswered ? before.sub : state.deletedSub;
  if (switched) endPractice();
  if (rematch?.sub === maybeDeleted) endRematch();
});
