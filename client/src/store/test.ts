import { create } from 'zustand';

import type { Mode, TestKind } from '../types/test';

/** What the words card's header picked this visit. Settings' Default test is what loads when Typurr opens. */
interface TestState {
  /** The mode and length picked in the words card's header, or null to follow the default test. */
  picked: Pick<TestKind, 'mode' | 'length'> | null;
  punctuation: boolean;
  numbers: boolean;
  pickLength: (mode: Mode, length: number) => void;
  setPunctuation: (on: boolean) => void;
  setNumbers: (on: boolean) => void;
}

/** The test's options for this visit, which the words card's header and the test sheet change and the next test follows. */
export const useTestOptions = create<TestState>((set) => ({
  picked: null,
  punctuation: false,
  numbers: false,
  pickLength: (mode, length) => set({ picked: { mode, length } }),
  setPunctuation: (punctuation) => set({ punctuation }),
  setNumbers: (numbers) => set({ numbers }),
}));
