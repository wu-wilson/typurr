interface WordOptions {
  punctuation: boolean;
  numbers: boolean;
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

function pickInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makeNumber(): string {
  const digits = pickInt(1, 4);
  const low = digits === 1 ? 0 : 10 ** (digits - 1);
  return String(pickInt(low, 10 ** digits - 1));
}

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

export function generateWords(count: number, options: WordOptions): string[] {
  const stream = createWordStream(options);
  const words = Array.from({ length: count }, () => stream.next());
  const last = words.length - 1;
  if (options.punctuation && !/[.?!]$/.test(words[last])) {
    words[last] = `${words[last].replace(/,$/, '')}.`;
  }
  return words;
}
