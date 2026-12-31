import { matchPath, useLocation } from 'react-router';

import { PLACES } from '../components/common/places';

export function useCurrentPlace(): string | undefined {
  const { pathname } = useLocation();
  if (matchPath('/c/:id', pathname)) return '/';
  return PLACES.find(({ to }) => matchPath({ path: to, end: to === '/' }, pathname))?.to;
}
