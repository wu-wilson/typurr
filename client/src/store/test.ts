import { create } from 'zustand';

import type { Mode, TestKind } from '../types/test';

/** What was picked for the test this visit. Settings' Default test is what loads when Typurr opens. */
interface TestState {
  /** The mode and length picked this visit, or null to follow the default test. */
  picked: Pick<TestKind, 'mode' | 'length'> | null;
  punctuation: boolean;
  numbers: boolean;
  pickLength: (mode: Mode, length: number) => void;
  setPunctuation: (on: boolean) => void;
  setNumbers: (on: boolean) => void;
}

/** The options the next test follows this visit, set from the words card's header, the test sheet or another page's request. */
export const useTestOptions = create<TestState>((set) => ({
  picked: null,
  punctuation: false,
  numbers: false,
  pickLength: (mode, length) => set({ picked: { mode, length } }),
  setPunctuation: (punctuation) => set({ punctuation }),
  setNumbers: (numbers) => set({ numbers }),
}));
