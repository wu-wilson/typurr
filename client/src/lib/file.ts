import { localDay } from './time';

const DOWNLOAD_STARTS_WITHIN_MS = 10_000;

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_STARTS_WITHIN_MS);
}

export function saveFile(file: unknown): string {
  const name = `typurr-${localDay(new Date())}.json`;
  saveBlob(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), name);
  return name;
}
