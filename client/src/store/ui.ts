import { create } from 'zustand';

/** What the shell has open, shared between the header, the account menu and the screens. */
interface UiState {
  /** The account menu: a dropdown from desktop up, a sheet on a phone. A guest's holds Continue with Google. */
  menuOpen: boolean;
  /** Sign in asked for, from the header or a message, until the shell opens the menu where Continue with Google lives. */
  signInOpen: boolean;
  /** A cat whose look the site wears for now without being worn, like a starter box as it opens. Null wears the worn cat. */
  previewCat: string | null;
  /** Changes on their way from controls that show their own line if one fails, so the page's message doesn't. */
  changesInPlace: number;
  openMenu: () => void;
  closeMenu: () => void;
  openSignIn: () => void;
  closeSignIn: () => void;
  setPreviewCat: (catId: string | null) => void;
  /** Counts a change from such a control: 1 as it goes, and -1 once it's answered. */
  countChangeInPlace: (step: 1 | -1) => void;
}

/** The shell's open things: the account menu, the sign in flag, a look previewed before it's worn, and changes in place. */
export const useUi = create<UiState>((set) => ({
  menuOpen: false,
  signInOpen: false,
  previewCat: null,
  changesInPlace: 0,
  openMenu: () => set({ menuOpen: true }),
  closeMenu: () => set({ menuOpen: false }),
  openSignIn: () => set({ signInOpen: true }),
  closeSignIn: () => set({ signInOpen: false }),
  setPreviewCat: (previewCat) => set({ previewCat }),
  countChangeInPlace: (step) => set((state) => ({ changesInPlace: Math.max(0, state.changesInPlace + step) })),
}));
