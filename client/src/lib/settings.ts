import type { Settings } from '../types/settings';

export function choicesOf(chosen: Partial<Settings>): string {
  return JSON.stringify(Object.entries(chosen).sort(([a], [b]) => (a < b ? -1 : 1)));
}
