import { localDay } from './time';

import type { TypurrFile } from '../types/file';

/**
 * Hands a file to the browser's downloads through a link.
 * @param blob - The file's contents
 * @param name - The file's name
 */
export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Give the download a moment to start before the URL goes.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Saves the account's file to the device's downloads as `typurr-YYYY-MM-DD.json`.
 * @param file - The account's file
 * @returns The name it saved under
 */
export function saveFile(file: TypurrFile): string {
  const name = `typurr-${localDay(new Date())}.json`;
  download(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), name);
  return name;
}
