import { matchPath, useLocation } from 'react-router';

import { CHALLENGE_PATH, PLACES } from '../components/common/places';

export function useCurrentPlace(): string | undefined {
  const { pathname } = useLocation();
  if (matchPath(CHALLENGE_PATH, pathname)) return '/';
  return PLACES.find(({ to }) => matchPath({ path: to, end: to === '/' }, pathname))?.to;
}
