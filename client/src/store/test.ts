import { create } from 'zustand';

import type { Mode, TestKind } from '../types/test';

interface TestState {
  picked: Pick<TestKind, 'mode' | 'length'> | null;
  punctuation: boolean;
  numbers: boolean;
  pickLength: (mode: Mode, length: number) => void;
  setPunctuation: (on: boolean) => void;
  setNumbers: (on: boolean) => void;
}

export const useTestOptions = create<TestState>((set) => ({
  picked: null,
  punctuation: false,
  numbers: false,
  pickLength: (mode, length) => set({ picked: { mode, length } }),
  setPunctuation: (punctuation) => set({ punctuation }),
  setNumbers: (numbers) => set({ numbers }),
}));
