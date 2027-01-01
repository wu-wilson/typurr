import type { IconName } from './Icon';

interface Place {
  to: string;
  label: string;
  icon: IconName;
}

export const CHALLENGE_PATH = '/c/:id';

export function challengeLink(id: string): string {
  return `${window.location.origin}/c/${id}`;
}

export const PLACES: readonly Place[] = [
  { to: '/', label: 'Type', icon: 'type' },
  { to: '/cafe', label: 'Cafe', icon: 'cafe' },
  { to: '/shop', label: 'Shop', icon: 'shop' },
  { to: '/stats', label: 'Stats', icon: 'stats' },
];
