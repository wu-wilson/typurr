const YYYY_MM_DD_LOCALE = 'en-CA';

export function localDay(time: string | Date): string {
  const inCurrentZone = new Intl.DateTimeFormat(YYYY_MM_DD_LOCALE, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return inCurrentZone.format(new Date(time));
}

export function spokenDate(time: string): string {
  const date = new Date(time);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: sameYear ? undefined : 'numeric' });
}

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
