import { create } from 'zustand';

interface UiState {
  menuOpen: boolean;
  signInOpen: boolean;
  previewCat: string | null;
  changesInPlace: number;
  newsHolds: number;
  openMenu: () => void;
  closeMenu: () => void;
  openSignIn: () => void;
  closeSignIn: () => void;
  setPreviewCat: (catId: string | null) => void;
  countChangeInPlace: (step: 1 | -1) => void;
  countNewsHold: (step: 1 | -1) => void;
}

export const useUi = create<UiState>((set) => ({
  menuOpen: false,
  signInOpen: false,
  previewCat: null,
  changesInPlace: 0,
  newsHolds: 0,
  openMenu: () => set({ menuOpen: true }),
  closeMenu: () => set({ menuOpen: false }),
  openSignIn: () => set({ signInOpen: true }),
  closeSignIn: () => set({ signInOpen: false }),
  setPreviewCat: (previewCat) => set({ previewCat }),
  countChangeInPlace: (step) => set((state) => ({ changesInPlace: state.changesInPlace + step })),
  countNewsHold: (step) => set((state) => ({ newsHolds: state.newsHolds + step })),
}));
