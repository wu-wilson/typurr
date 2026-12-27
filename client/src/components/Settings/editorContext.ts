import { createContext, useContext } from 'react';

import type { SettingsEditor } from '../../hooks/useSettingsEditor';

export const SettingsEditorContext = createContext<SettingsEditor | null>(null);

export function useEditor(): SettingsEditor | null {
  return useContext(SettingsEditorContext);
}
