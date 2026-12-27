import { localDay } from './time';

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function saveFile(file: unknown): string {
  const name = `typurr-${localDay(new Date())}.json`;
  download(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), name);
  return name;
}
