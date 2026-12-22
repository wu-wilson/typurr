import { createContext, useContext } from 'react';

import type { SettingsEditor } from '../../hooks/useSettingsEditor';

/** Settings' editor, shared by every row and section on its page. */
export const SettingsEditorContext = createContext<SettingsEditor | null>(null);

/**
 * Reads Settings' editor from the page.
 * @returns The editor, or null outside Settings, as on the Account page, whose rows do without it
 */
export function useEditor(): SettingsEditor | null {
  return useContext(SettingsEditorContext);
}
