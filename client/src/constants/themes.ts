import { contrast, luminance, mix } from '../lib/color';

/** The ten custom properties a look sets: the header's tint and its text, selection, the accent and the words. */
type LookToken = 'rail' | 'rail-line' | 'rail-ink' | 'rail-ink-2' | 'tint' | 'tint-line' | 'acc' | 'acc-t' | 'cat-bg' | 'untyped';

/** A look: each token as a `#RRGGBB` color. */
type Look = Record<LookToken, string>;

/** A cat's six seed colors, in the order its swatches show them. */
type Seeds = readonly [bg: string, panel: string, ink: string, sub: string, acc: string, blush: string];

const WHITE = '#FFFFFF';
const INK = '#1E1A17';

/** Text a person reads reaches this contrast on its background. */
const READABLE = 4.5;

/** Every cat's seed colors, by cast id. */
export const SEEDS: Record<string, Seeds> = {
  miso: ['#FEFCF9', '#FDF9F2', '#3B2A22', '#857A74', '#E98A3E', '#F2A0A0'],
  soot: ['#151318', '#1E1C22', '#F4EEE6', '#9F9B98', '#F2C14E', '#C98A8E'],
  juniper: ['#FCF9F4', '#F9F3EA', '#3A2A22', '#847972', '#3A6FA6', '#F2A0A0'],
  ember: ['#1A1210', '#211814', '#F4EEE6', '#A19A95', '#E89A4A', '#B06A5E'],
  biscuit: ['#FBE5D1', '#F7CCA4', '#4A2C1C', '#8D7261', '#D27330', '#F2A0A0'],
  pepper: ['#E7E6E3', '#D0CDC9', '#2B2A2C', '#727172', '#5E7A4A', '#F2A0A0'],
  tofu: ['#FEFDFC', '#FDFBF8', '#6A625A', '#A29D98', '#E07A93', '#F2A8A8'],
  olive: ['#141317', '#1C1B20', '#F4EEE6', '#9F9B97', '#D2434F', '#E59A9A'],
  fig: ['#E3D6CB', '#C7AE99', '#3A2616', '#7A695B', '#B5472F', '#F2A0A0'],
  mochi: ['#FCF6EE', '#F8EDDD', '#6B4E3A', '#A28E7E', '#5E8C6C', '#F2A0A0'],
  sesame: ['#DFE0E2', '#C1C1C5', '#2E2E33', '#717276', '#3E8C86', '#F2A0A0'],
  pumpkin: ['#FFFEFD', '#FFFEFB', '#4A2C1C', '#8F7C72', '#D2433F', '#F2A0A0'],
  bean: ['#FFFEFD', '#FFFEFB', '#1E1C20', '#747274', '#4A86C5', '#F2A0A0'],
  clover: ['#FFFEFD', '#FFFEFB', '#2E2E33', '#7D7D80', '#4E9A52', '#F2A0A0'],
  noodle: ['#FBF8F3', '#F7F1E7', '#3A2A22', '#837871', '#D2703F', '#F2A0A0'],
  waffle: ['#F9EAD4', '#F2D6AB', '#5A3A1C', '#967D62', '#C98F3E', '#F2A0A0'],
  sage: ['#373C46', '#515864', '#F4EEE6', '#ACAAA9', '#6CC07A', '#F2A0A0'],
  taro: ['#FEFCFA', '#FDFAF6', '#3F3A3C', '#888484', '#C9962A', '#F2A0A0'],
  marble: ['#F3F3F4', '#E7E7EA', '#2B2B30', '#77777A', '#7A5A3A', '#F2A0A0'],
  butter: ['#FCF7EB', '#FAEFD8', '#6B4E3A', '#A28E7D', '#D98AA0', '#F2A0A0'],
  inky: ['#141317', '#1C1B20', '#F4EEE6', '#9F9B97', '#F2C14E', '#C98A8E'],
  comet: ['#161A24', '#232A3A', '#F4EEE6', '#A09D9C', '#F5D36A', '#F2A0A0'],
  duchess: ['#FDF9F5', '#FBF4EC', '#6B4E3A', '#A28F81', '#C9708A', '#F2A0A0'],
  naru: ['#FAE7D5', '#F5D0AC', '#4A2C1C', '#8D7362', '#E07B39', '#E8908A'],
  sasu: ['#FFFEFD', '#FFFEFB', '#2B2A2C', '#7C7B7B', '#4E7FB0', '#E8A0A0'],
  pip: ['#382319', '#4A3022', '#F4EEE6', '#ADA198', '#6DBE5E', '#D79A8A'],
  catnip: ['#F2E8DD', '#E6D2BB', '#4A3020', '#8A7668', '#4E7A4A', '#E09A92'],
  pita: ['#F9EED8', '#F4DFB3', '#5A3A1C', '#967E63', '#B5652E', '#E8A0A0'],
  churro: ['#EBD5CA', '#D8AD97', '#3E1E12', '#806458', '#2E6FAE', '#E8A090'],
  pickle: ['#FFFEFD', '#FFFEFB', '#3A2616', '#85786E', '#4E8C40', '#F2A0A0'],
  maple: ['#392016', '#4C2C20', '#F4EEE6', '#ADA097', '#E07A3A', '#D8968A'],
  dumpling: ['#FFFEFD', '#FFFEFB', '#3A3A40', '#858488', '#3E78B8', '#F2A0A0'],
  purl: ['#1C1A1F', '#28262C', '#F4EEE6', '#A29D9A', '#E46F8A', '#C98A8E'],
  peaches: ['#FCEEE4', '#F9DFCA', '#6A3E2A', '#A18171', '#D9708A', '#F29A9A'],
  boba: ['#DEDFE4', '#BFC1CA', '#2E2C34', '#717077', '#9A6A3E', '#E2A2A2'],
  nutmeg: ['#F3E3D2', '#E7C7A6', '#3A2412', '#806D5B', '#8A6A3A', '#F2A0A0'],
  yuzu: ['#FDFCFA', '#FBF8F6', '#4A3E4C', '#8E868E', '#B8962A', '#F2A0A0'],
  hazel: ['#E7D9CD', '#CFB59E', '#3A2414', '#7C695A', '#5E4A8A', '#F2A0A0'],
  laurel: ['#121A15', '#1C2A21', '#F4EEE6', '#9E9D97', '#E2B04A', '#E8A8A8'],
  admiral: ['#0F1826', '#1A2638', '#F4EEE6', '#9D9D9D', '#E2B04A', '#F2A0A0'],
  gogo: ['#FEFDFC', '#FDFBF8', '#6A625A', '#A29D98', '#3FA9F5', '#F2A8A8'],
  scarecrow: ['#F0F1F3', '#E1E3E7', '#3A3E46', '#7F8288', '#9A7FD0', '#E0A0A8'],
  webster: ['#EDEEF0', '#DBDDE2', '#3A3E46', '#7E8187', '#B8283A', '#F2A0A0'],
  moonpie: ['#C4C4CF', '#8C8BA0', '#14122A', '#575669', '#4F4A9E', '#C98A9E'],
  ruffy: ['#DED5D0', '#BFADA2', '#2E1E16', '#71645D', '#2A8C9A', '#D8909A'],
  cornbread: ['#F9E9D2', '#F2D4A8', '#4A2C1C', '#8C7461', '#9C5A2E', '#F2A0A0'],
  marshmallow: ['#FEFDFC', '#FDFBF8', '#6A625A', '#A29D98', '#D8A83E', '#F2A8A8'],
  crumble: ['#F4EADE', '#EAD6BF', '#4A3220', '#8B7868', '#E8621C', '#F2A0A0'],
  taffy: ['#E4E5E7', '#CACCD0', '#2E3036', '#737579', '#8A3A7E', '#F2A0A0'],
  paprika: ['#FCF8F1', '#FAF1E3', '#6B4E3A', '#A28F80', '#B22222', '#F2A0A0'],
};

/** Before the first cat, and for a guest: warm gray with the lights off, and the accent in ink. */
const GUEST_LOOK: Look = {
  'rail': '#F4F2EF',
  'rail-line': '#E6E2DC',
  'rail-ink': INK,
  'rail-ink-2': '#5B554F',
  'tint': '#F2EFEB',
  'tint-line': '#E2DDD6',
  'acc': INK,
  'acc-t': INK,
  'cat-bg': '#EEEAE5',
  'untyped': '#A69F98',
};

/** The looks tuned by eye, which win over the rule where they differ from it. */
const TUNED: Record<string, Look> = {
  miso: { 'rail': '#FCF0E4', 'rail-line': '#F1DDC8', 'rail-ink': INK, 'rail-ink-2': '#5E554D', 'tint': '#FDF3E9', 'tint-line': '#F2DCC4', 'acc': '#E98A3E', 'acc-t': '#A85424', 'cat-bg': '#FBE8D5', 'untyped': '#AAA19A' },
  soot: { 'rail': '#221F26', 'rail-line': '#36323C', 'rail-ink': '#F4EEE6', 'rail-ink-2': '#B9B2AA', 'tint': '#FBF4E0', 'tint-line': '#EBD9A6', 'acc': '#E9B53F', 'acc-t': '#86620F', 'cat-bg': '#2E2A33', 'untyped': '#AAA19A' },
  juniper: { 'rail': '#EEF3F8', 'rail-line': '#D8E2EC', 'rail-ink': INK, 'rail-ink-2': '#535A62', 'tint': '#EDF3F9', 'tint-line': '#CCDBEA', 'acc': '#3A6FA6', 'acc-t': '#2F5D8C', 'cat-bg': '#E3ECF5', 'untyped': '#A39F9C' },
  pepper: { 'rail': '#F0F1EC', 'rail-line': '#DEE1D7', 'rail-ink': INK, 'rail-ink-2': '#555A50', 'tint': '#EEF2EA', 'tint-line': '#D3DDCB', 'acc': '#5E7A4A', 'acc-t': '#4B623B', 'cat-bg': '#E4E9DF', 'untyped': '#A39F9A' },
};

/**
 * Moves a color toward ink, or toward a light ink on a dark header, in 1% steps until it reads on every background given.
 * @param color - The color to start from
 * @param backgrounds - What it must read on
 * @param from - How far to start along the way, 0 to 1
 * @param toward - Where the steps lead, ink unless given
 * @returns The first step that reaches 4.5 to 1 on all of them, or `toward` itself when none does
 */
function readableOn(color: string, backgrounds: string[], from = 0, toward = INK): string {
  for (let step = Math.round(from * 100); step < 100; step++) {
    const candidate = mix(toward, color, step / 100);
    if (backgrounds.every((background) => contrast(candidate, background) >= READABLE)) return candidate;
  }
  return toward;
}

/**
 * A cat's look by one rule, from its accent and its background.
 * @param seeds - The cat's six seed colors
 * @returns Its look: tints of the accent over white, stronger for a light accent, accent text darkened until it reads on
 *   white and the tint, and for a dark cat a dark header over the same light page
 */
function deriveLook([bg, , , , acc]: Seeds): Look {
  const strong = luminance(acc) >= 0.2;
  const tinted = (share: number): string => mix(acc, WHITE, share);
  const tint = tinted(strong ? 0.1 : 0.06);
  const accent = { 'tint': tint, 'tint-line': tinted(strong ? 0.3 : 0.2), 'acc': acc, 'acc-t': readableOn(acc, [WHITE, tint]), 'untyped': '#AAA19A' };
  if (luminance(bg) < 0.05) {
    const rail = mix(WHITE, bg, 0.06);
    const railInk = '#F4EEE6';
    return {
      ...accent,
      'rail': rail,
      'rail-line': mix(WHITE, rail, 0.1),
      'rail-ink': railInk,
      'rail-ink-2': readableOn('#B9B2AA', [rail], 0, railInk),
      'cat-bg': mix(WHITE, rail, 0.06),
    };
  }
  const rail = tinted(strong ? 0.14 : 0.08);
  return {
    ...accent,
    'rail': rail,
    'rail-line': mix(INK, tinted(strong ? 0.24 : 0.16), 0.03),
    'rail-ink': INK,
    'rail-ink-2': readableOn(rail, [rail], 0.7),
    'cat-bg': tinted(strong ? 0.2 : 0.12),
  };
}

/** Every cat's look, by cast id: the tuned four, and the rule for the rest. */
const LOOKS: Record<string, Look> = Object.fromEntries(Object.entries(SEEDS).map(([id, seeds]) => [id, TUNED[id] ?? deriveLook(seeds)]));

/**
 * A cat's look, or the gray one before the first cat.
 * @param catId - A cast id, or null before the first cat. An id that isn't a cat's, as the starter reveal previews, gets
 *   the gray look too
 * @returns The look
 */
export function lookFor(catId: string | null): Look {
  return (catId && LOOKS[catId]) || GUEST_LOOK;
}
