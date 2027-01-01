import { create } from 'zustand';

interface UiState {
  menuOpen: boolean;
  signInPresses: number;
  previewCat: string | null;
  changesInPlace: number;
  newsHolds: number;
  openMenu: () => void;
  closeMenu: () => void;
  openSignIn: () => void;
  setPreviewCat: (catId: string | null) => void;
  countChangeInPlace: (step: 1 | -1) => void;
  countNewsHold: (step: 1 | -1) => void;
}

export const useUi = create<UiState>((set) => ({
  menuOpen: false,
  signInPresses: 0,
  previewCat: null,
  changesInPlace: 0,
  newsHolds: 0,
  openMenu: () => set({ menuOpen: true }),
  closeMenu: () => set({ menuOpen: false }),
  openSignIn: () => set((state) => ({ menuOpen: true, signInPresses: state.signInPresses + 1 })),
  setPreviewCat: (previewCat) => set({ previewCat }),
  countChangeInPlace: (step) => set((state) => ({ changesInPlace: state.changesInPlace + step })),
  countNewsHold: (step) => set((state) => ({ newsHolds: state.newsHolds + step })),
}));
