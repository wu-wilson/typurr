import { useEffect } from 'react';

const SITE_NAME = 'Typurr';

let current = SITE_NAME;

export function useScreenName(name: string | null): void {
  useEffect(() => {
    current = name ?? SITE_NAME;
  }, [name]);
}

export function screenName(): string {
  return current;
}
