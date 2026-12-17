/** Switches that change the words a test shows. */
interface WordOptions {
  punctuation: boolean;
  numbers: boolean;
}

/** An endless run of test words, for a time test that keeps adding words ahead of the caret. */
interface WordStream {
  next: () => string;
}

/** The `english` list: 200 common English words. */
const ENGLISH = [
  'the', 'be', 'of', 'and', 'a', 'to', 'in', 'he', 'have', 'it', 'that', 'for', 'they', 'with', 'as', 'not', 'on',
  'she', 'at', 'by', 'this', 'we', 'you', 'do', 'but', 'from', 'or', 'which', 'one', 'would', 'all', 'will', 'there',
  'say', 'who', 'make', 'when', 'can', 'more', 'if', 'no', 'man', 'out', 'other', 'so', 'what', 'time', 'up', 'go',
  'about', 'than', 'into', 'could', 'state', 'only', 'new', 'year', 'some', 'take', 'come', 'these', 'know', 'see',
  'use', 'get', 'like', 'then', 'first', 'any', 'work', 'now', 'may', 'such', 'give', 'over', 'think', 'most', 'even',
  'find', 'day', 'also', 'after', 'way', 'many', 'must', 'look', 'before', 'great', 'back', 'through', 'long', 'where',
  'much', 'should', 'well', 'people', 'down', 'own', 'just', 'because', 'good', 'each', 'those', 'feel', 'seem', 'how',
  'high', 'too', 'place', 'little', 'world', 'very', 'still', 'nation', 'hand', 'old', 'life', 'tell', 'write',
  'become', 'here', 'show', 'house', 'both', 'between', 'need', 'mean', 'call', 'develop', 'under', 'last', 'right',
  'move', 'thing', 'general', 'school', 'never', 'same', 'another', 'begin', 'while', 'number', 'part', 'turn', 'real',
  'leave', 'might', 'want', 'point', 'form', 'off', 'child', 'few', 'small', 'since', 'against', 'ask', 'late', 'home',
  'interest', 'large', 'person', 'end', 'open', 'public', 'follow', 'during', 'present', 'without', 'again', 'hold',
  'govern', 'around', 'possible', 'head', 'consider', 'word', 'program', 'problem', 'however', 'lead', 'system', 'set',
  'order', 'eye', 'plan', 'run', 'keep', 'face', 'fact', 'group', 'play', 'stand', 'increase', 'early', 'course',
  'change', 'help', 'line', 'water',
];

/** About one word in ten is a number with numbers on. */
const NUMBER_SHARE = 0.1;

/** About one word in eight inside a sentence takes a comma with punctuation on. */
const COMMA_SHARE = 0.12;

/** How a sentence ends, with the full stop most often. */
const SENTENCE_ENDS = ['.', '.', '.', '.', '.', '.', '.', '.', '?', '!'];

/** The shortest and longest sentence, in words. */
const SENTENCE_WORDS = { min: 4, max: 11 };

/**
 * Picks a whole number at random.
 * @param min - The lowest it can be
 * @param max - The highest it can be
 * @returns A number from `min` to `max`, both included
 */
function pickInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/**
 * Makes a number of one to four digits, never led by a zero.
 * @returns The number as a word
 */
function makeNumber(): string {
  const digits = pickInt(1, 4);
  const low = digits === 1 ? 0 : 10 ** (digits - 1);
  return String(pickInt(low, 10 ** digits - 1));
}

/**
 * Starts an endless run of words from the `english` list, never the same word twice in a row.
 * @param options - Whether punctuation and numbers are on. Punctuation capitalizes each sentence's first word, ends
 *   sentences with `.`, `?` or `!` and adds the odd comma, and numbers swaps about one word in ten for a number
 * @returns A stream whose `next` gives the following word
 */
export function createWordStream(options: WordOptions): WordStream {
  let previous = '';
  let sentenceLeft = 0;
  let sentenceStart = true;

  function pickBase(): string {
    let base = previous;
    while (base === previous) {
      base = options.numbers && Math.random() < NUMBER_SHARE ? makeNumber() : ENGLISH[pickInt(0, ENGLISH.length - 1)];
    }
    previous = base;
    return base;
  }

  return {
    next: () => {
      let word = pickBase();
      if (!options.punctuation) return word;
      if (sentenceStart) {
        sentenceLeft = pickInt(SENTENCE_WORDS.min, SENTENCE_WORDS.max);
        word = word.charAt(0).toUpperCase() + word.slice(1);
      }
      sentenceLeft--;
      sentenceStart = sentenceLeft === 0;
      if (sentenceStart) return word + SENTENCE_ENDS[pickInt(0, SENTENCE_ENDS.length - 1)];
      return Math.random() < COMMA_SHARE ? `${word},` : word;
    },
  };
}

/**
 * Makes a words test's words. With punctuation on, the last word ends its sentence.
 * @param count - How many words
 * @param options - Whether punctuation and numbers are on
 * @returns The words in order
 */
export function generateWords(count: number, options: WordOptions): string[] {
  const stream = createWordStream(options);
  const words = Array.from({ length: count }, () => stream.next());
  const last = words.length - 1;
  if (options.punctuation && last >= 0 && !/[.?!]$/.test(words[last])) {
    words[last] = `${words[last].replace(/,$/, '')}.`;
  }
  return words;
}
