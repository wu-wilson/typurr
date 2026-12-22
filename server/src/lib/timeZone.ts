/** Older zone names some browsers still report, mapped to the current ones so an account's zone keeps one name. */
const LEGACY_ZONES: Record<string, string> = {
  'Africa/Asmera': 'Africa/Asmara',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Catamarca': 'America/Argentina/Catamarca',
  'America/Coral_Harbour': 'America/Atikokan',
  'America/Cordoba': 'America/Argentina/Cordoba',
  'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Jujuy': 'America/Argentina/Jujuy',
  'America/Louisville': 'America/Kentucky/Louisville',
  'America/Mendoza': 'America/Argentina/Mendoza',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
  'Europe/Uzhgorod': 'Europe/Kyiv',
  'Europe/Zaporozhye': 'Europe/Kyiv',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
};

/**
 * Map a browser's time zone name to its current name, when Node's own time zone data knows it.
 * @param zone - The name the browser reported, e.g. `Asia/Calcutta`
 * @returns The current name, e.g. `Asia/Kolkata`, the name as given when it isn't a known legacy one, or `null` when it
 *   names no zone, like `Abc/Def+100`, which Postgres would read as a POSIX rule 100 hours behind UTC
 */
export function canonicalZone(zone: string): string | null {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
  } catch (err) {
    if (err instanceof RangeError) return null;
    throw err;
  }
  return Object.hasOwn(LEGACY_ZONES, zone) ? LEGACY_ZONES[zone] : zone;
}
