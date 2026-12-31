const MAX_LENGTH = 24;
export const MAX_UNTIDY_LENGTH = 200;

const JOINERS_AND_VARIANTS = /[\u200c\u200d\p{VS}]/gu;
const SPACES = /\p{Zs}+/gu;

const APOSTROPHES = "'‘’\\u05f3";
const HYPHENS = '\\-\\u05be';
const NAME_DIVIDERS = '·・\\u0f0b';
const LETTER = '[[\\p{L}\\p{N}]--[\\p{DI}\\p{ExtPict}]][[\\p{Mn}\\p{Mc}]--\\p{DI}]{0,6}';
const DOT_OUTSIDE_A_LINK = '\\.(?!\\p{L}\\p{M}*\\p{L}|\\p{N})';
const NAME_PART = `${LETTER}|[${APOSTROPHES}${HYPHENS}${NAME_DIVIDERS}]|${DOT_OUTSIDE_A_LINK}`;

const FIRST_NAME = new RegExp(`${LETTER}(?:${NAME_PART})*`, 'v');
export const CHOSEN_NAME = new RegExp(`^(?=.{1,${MAX_LENGTH}}$)(?=.*${LETTER})(?:${NAME_PART}| )+$`, 'v');

export function tidyName(name: string): string {
  return name.replace(JOINERS_AND_VARIANTS, '').normalize('NFC').replace(SPACES, ' ').trim();
}

function firstName(googleName: string): string | null {
  const found = tidyName(googleName.slice(0, MAX_UNTIDY_LENGTH)).match(FIRST_NAME);
  return found ? Array.from(found[0]).slice(0, MAX_LENGTH).join('') : null;
}

export function shownName(chosen: string | null, googleName: string | null): string | null {
  return chosen ?? (googleName === null ? null : firstName(googleName));
}
