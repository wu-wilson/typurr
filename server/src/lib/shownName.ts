const JOINERS = /[\u200c\u200d]/g;
const FIRST_NAME = /[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}'’-]|\.(?!\p{L}{2})){0,23}/u;

export function shownName(chosen: string | null, googleName: string | null): string | null {
  return chosen ?? googleName?.replace(JOINERS, '').match(FIRST_NAME)?.[0] ?? null;
}
