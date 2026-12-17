/**
 * Finds the local day a time falls on in the zone the device is in now.
 * @param time - An ISO time or a Date
 * @returns The day as `YYYY-MM-DD`
 */
export function localDay(time: string | Date): string {
  // Made each time, since a formatter keeps the zone it was made in. The `en-CA` locale writes `YYYY-MM-DD`.
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(time));
}

/**
 * Gives the device's IANA time zone, which sign in and every test send so the account's day follows the player.
 * @returns A zone such as `Europe/London`
 */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
