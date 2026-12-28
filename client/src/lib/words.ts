interface WordOptions {
  punctuation: boolean;
  numbers: boolean;
  practiceLetters: readonly string[] | null;
}

interface WordStream {
  next: () => string;
}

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
  'change', 'help', 'line', 'water', 'next', 'quick', 'job', 'size', 'six', 'question', 'join', 'zero', 'box', 'quiet',
  'enjoy', 'lazy', 'text', 'equal', 'jump', 'prize', 'fix', 'square', 'juice', 'pizza', 'mix', 'queen', 'jar', 'zoo',
  'exit', 'quote', 'joy', 'quiz', 'fox',
];

const NUMBER_SHARE = 0.1;
const COMMA_SHARE = 0.12;
const SENTENCE_ENDS = ['.', '.', '.', '.', '.', '.', '.', '.', '?', '!'];
const SENTENCE_WORDS = { min: 4, max: 11 };
const KEEP_ORDINARY_CHANCE = 0.5;
const TURN_SPREAD = 8;
const RECENT_WORDS = 5;

function pickInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makeNumber(): string {
  const digits = pickInt(1, 4);
  const low = digits === 1 ? 0 : 10 ** (digits - 1);
  return String(pickInt(low, 10 ** digits - 1));
}

function pickFrom(words: readonly string[]): string {
  return words[pickInt(0, words.length - 1)];
}

function timesIn(word: string, letter: string): number {
  return word.split(letter).length - 1;
}

function pickPracticeWord(seen: ReadonlyMap<string, number>, recent: readonly string[]): string {
  const isOrdinary = (word: string): boolean => ![...seen.keys()].some((letter) => word.includes(letter));
  const ordinary = pickFrom(ENGLISH);
  if (isOrdinary(ordinary) && Math.random() < KEEP_ORDINARY_CHANCE) return ordinary;
  const average = [...seen.values()].reduce((sum, count) => sum + count, 0) / seen.size;
  const lead = (word: string): number => [...seen].reduce((sum, [letter, count]) => sum + timesIn(word, letter) * (count - average), 0);
  const turns = ENGLISH.filter((word) => !isOrdinary(word) && !recent.includes(word)).map((word) => ({ word, at: lead(word) + Math.random() * TURN_SPREAD }));
  return turns.reduce((first, turn) => (turn.at < first.at ? turn : first)).word;
}

export function createWordStream(options: WordOptions): WordStream {
  const seen = options.practiceLetters && new Map(options.practiceLetters.map((letter) => [letter, 0]));
  let recent: string[] = [];
  let sentenceLeft = 0;
  let sentenceStart = true;

  function pickBase(): string {
    const [previous = ''] = recent;
    let base = previous;
    while (base === previous) {
      if (options.numbers && Math.random() < NUMBER_SHARE) base = makeNumber();
      else base = seen ? pickPracticeWord(seen, recent) : pickFrom(ENGLISH);
    }
    recent = [base, ...recent].slice(0, RECENT_WORDS);
    seen?.forEach((count, letter) => seen.set(letter, count + timesIn(base, letter)));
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

export function generateWords(count: number, options: WordOptions): string[] {
  const stream = createWordStream(options);
  const words = Array.from({ length: count }, () => stream.next());
  const last = words.length - 1;
  if (options.punctuation && !/[.?!]$/.test(words[last])) {
    words[last] = `${words[last].replace(/,$/, '')}.`;
  }
  return words;
}
