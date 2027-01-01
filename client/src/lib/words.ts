interface WordOptions {
  punctuation: boolean;
  numbers: boolean;
  practiceLetters: readonly string[] | null;
}

interface WordStream {
  next: () => string;
}

const ENGLISH = [
  'a', 'able', 'about', 'above', 'acquire', 'across', 'add', 'adjust', 'adventure', 'after', 'afternoon', 'again',
  'against', 'ago', 'air', 'all', 'allow', 'almost', 'alone', 'along', 'already', 'also', 'although', 'always', 'am',
  'amaze', 'amazing', 'among', 'an', 'and', 'animal', 'another', 'answer', 'antique', 'any', 'anything', 'apologize',
  'apple', 'aquarium', 'are', 'arm', 'around', 'arrive', 'art', 'artist', 'as', 'ask', 'at', 'autumn', 'awake', 'away',
  'back', 'bake', 'baker', 'balance', 'ball', 'balloon', 'banana', 'banjo', 'banquet', 'basket', 'be', 'beach', 'bear',
  'beautiful', 'beauty', 'because', 'become', 'bee', 'been', 'before', 'begin', 'behind', 'believe', 'bell', 'belong',
  'below', 'best', 'better', 'between', 'beyond', 'big', 'bird', 'birthday', 'blanket', 'blink', 'blue', 'boat', 'bold',
  'book', 'both', 'bottle', 'bounce', 'bouquet', 'bowl', 'box', 'brain', 'brave', 'bread', 'breakfast', 'breeze',
  'bridge', 'bright', 'bring', 'brother', 'brush', 'build', 'building', 'bus', 'busy', 'but', 'butter', 'butterfly',
  'button', 'buy', 'buzz', 'by', 'cake', 'calendar', 'call', 'calm', 'camp', 'can', 'candle', 'captain', 'car', 'card',
  'careful', 'carry', 'castle', 'cat', 'catch', 'celebrate', 'center', 'chair', 'chance', 'change', 'check', 'cheerful',
  'cheese', 'child', 'chocolate', 'choice', 'choose', 'circle', 'city', 'class', 'clean', 'clear', 'clever', 'climb',
  'clock', 'close', 'cloud', 'coat', 'coffee', 'cold', 'color', 'come', 'comfortable', 'common', 'computer', 'consider',
  'context', 'continue', 'cook', 'cookie', 'cool', 'copy', 'corner', 'couch', 'could', 'count', 'course', 'cover',
  'cozy', 'create', 'cross', 'cup', 'curious', 'cute', 'dance', 'date', 'day', 'decide', 'deliver', 'design', 'desk',
  'develop', 'different', 'dinner', 'discover', 'dizzy', 'do', 'doctor', 'dog', 'door', 'double', 'down', 'doze',
  'dozen', 'draw', 'dream', 'dress', 'drive', 'drizzle', 'drop', 'dry', 'duck', 'during', 'each', 'eager', 'ear',
  'early', 'earth', 'easy', 'eat', 'egg', 'eight', 'elephant', 'else', 'empty', 'end', 'energy', 'enjoy', 'enough',
  'enter', 'equal', 'equally', 'equation', 'equipment', 'even', 'evening', 'every', 'everyone', 'everything', 'exact',
  'example', 'excellent', 'except', 'exchange', 'excited', 'exciting', 'excuse', 'exercise', 'exist', 'exit', 'expect',
  'expensive', 'experience', 'expert', 'explain', 'explore', 'express', 'extend', 'extra', 'eye', 'face', 'fact',
  'fall', 'family', 'famous', 'far', 'farm', 'fast', 'father', 'favorite', 'feather', 'feel', 'few', 'field', 'fill',
  'finally', 'find', 'fine', 'finish', 'first', 'fish', 'five', 'fix', 'fizz', 'flavor', 'flexible', 'float', 'floor',
  'flower', 'fluffy', 'fly', 'fold', 'follow', 'food', 'foot', 'for', 'forest', 'forget', 'form', 'four', 'fox', 'free',
  'freedom', 'freeze', 'frequent', 'fresh', 'friend', 'friendly', 'frog', 'from', 'front', 'frozen', 'full', 'funny',
  'future', 'fuzzy', 'game', 'garage', 'garden', 'gate', 'gather', 'gaze', 'general', 'gentle', 'get', 'giant', 'gift',
  'give', 'glass', 'glaze', 'glove', 'glow', 'go', 'goal', 'golden', 'good', 'govern', 'grass', 'gray', 'graze',
  'great', 'green', 'group', 'grow', 'guess', 'guest', 'habit', 'hair', 'half', 'hand', 'happen', 'happy', 'hat',
  'have', 'he', 'head', 'hear', 'heart', 'help', 'helpful', 'her', 'here', 'high', 'hike', 'hill', 'him', 'his',
  'history', 'hobby', 'hold', 'holiday', 'home', 'honey', 'hope', 'horizon', 'horse', 'hotel', 'hour', 'house', 'how',
  'however', 'hug', 'huge', 'hum', 'hungry', 'idea', 'if', 'imagine', 'important', 'improve', 'in', 'increase', 'index',
  'information', 'inside', 'instead', 'interest', 'into', 'invite', 'is', 'island', 'it', 'its', 'jacket', 'jam', 'jar',
  'jazz', 'jeans', 'jelly', 'jellyfish', 'jet', 'jewel', 'jewelry', 'jigsaw', 'jingle', 'job', 'jog', 'join', 'joke',
  'jolly', 'journal', 'journey', 'joy', 'joyful', 'judge', 'juggle', 'juice', 'juicy', 'jumbo', 'jump', 'jungle',
  'junior', 'just', 'justice', 'keep', 'key', 'keyboard', 'kind', 'king', 'kitchen', 'kite', 'kitten', 'knit', 'knock',
  'know', 'knowledge', 'lake', 'lamp', 'language', 'large', 'last', 'late', 'later', 'laugh', 'lazy', 'lead', 'leaf',
  'learn', 'leave', 'leg', 'lemon', 'less', 'lesson', 'let', 'letter', 'library', 'life', 'light', 'like', 'line',
  'liquid', 'list', 'listen', 'little', 'live', 'lively', 'lizard', 'long', 'look', 'loud', 'love', 'lovely', 'lucky',
  'lunch', 'luxury', 'made', 'magazine', 'magic', 'mailbox', 'major', 'majority', 'make', 'man', 'many', 'map',
  'market', 'maximum', 'may', 'maybe', 'maze', 'me', 'meadow', 'meal', 'mean', 'meaning', 'meet', 'melt', 'memory',
  'message', 'middle', 'midnight', 'might', 'milk', 'mind', 'minute', 'mirror', 'miss', 'mistake', 'mix', 'mixer',
  'mixture', 'model', 'moment', 'money', 'month', 'mood', 'moon', 'more', 'morning', 'most', 'mother', 'mountain',
  'mouse', 'move', 'much', 'museum', 'music', 'must', 'my', 'mystery', 'name', 'nation', 'natural', 'nature', 'near',
  'neat', 'need', 'neighbor', 'nest', 'never', 'new', 'news', 'next', 'nice', 'night', 'nine', 'ninja', 'no', 'noisy',
  'normal', 'nose', 'not', 'notebook', 'nothing', 'notice', 'now', 'number', 'object', 'ocean', 'of', 'off', 'often',
  'old', 'on', 'once', 'one', 'only', 'open', 'or', 'orange', 'order', 'organize', 'other', 'our', 'out', 'outside',
  'oven', 'over', 'owl', 'own', 'oxygen', 'pack', 'package', 'page', 'pair', 'pajamas', 'paper', 'parent', 'park',
  'part', 'pass', 'past', 'path', 'pattern', 'pause', 'paw', 'peaceful', 'pen', 'pencil', 'penguin', 'people',
  'perfect', 'perhaps', 'person', 'pick', 'picnic', 'picture', 'pie', 'piece', 'pillow', 'pink', 'pizza', 'place',
  'plan', 'planet', 'plant', 'plate', 'play', 'player', 'playful', 'playground', 'pocket', 'poem', 'point', 'possible',
  'potato', 'practice', 'present', 'pretty', 'pretzel', 'price', 'prize', 'problem', 'program', 'project', 'promise',
  'provide', 'public', 'puddle', 'pull', 'pumpkin', 'puppy', 'purple', 'purr', 'push', 'put', 'puzzle', 'quack',
  'quality', 'quantity', 'quarter', 'quartz', 'queen', 'quest', 'question', 'quick', 'quickly', 'quiet', 'quietly',
  'quill', 'quilt', 'quit', 'quite', 'quiz', 'quote', 'rabbit', 'rain', 'rainbow', 'rather', 'reach', 'read', 'ready',
  'real', 'realize', 'really', 'reason', 'recognize', 'relax', 'remember', 'repeat', 'reply', 'request', 'require',
  'rest', 'return', 'rhythm', 'rice', 'ride', 'right', 'ring', 'river', 'road', 'rock', 'rocket', 'roll', 'room',
  'round', 'row', 'run', 'safe', 'said', 'same', 'save', 'say', 'scarf', 'scene', 'school', 'science', 'screen', 'sea',
  'search', 'second', 'secret', 'see', 'seed', 'seem', 'send', 'sense', 'sentence', 'sequence', 'set', 'seven',
  'several', 'shadow', 'shape', 'share', 'she', 'sheep', 'shelf', 'shine', 'shiny', 'ship', 'shirt', 'shoe', 'shop',
  'short', 'should', 'show', 'side', 'sign', 'silence', 'silver', 'simple', 'since', 'sing', 'single', 'sister', 'sit',
  'six', 'sixty', 'size', 'skate', 'skill', 'skip', 'sky', 'sleep', 'sleepy', 'slide', 'slow', 'slowly', 'small',
  'smart', 'smell', 'smile', 'smooth', 'sneeze', 'snooze', 'snow', 'so', 'sock', 'soft', 'solve', 'some', 'someone',
  'something', 'sometimes', 'song', 'soon', 'sound', 'soup', 'space', 'speak', 'special', 'spell', 'spend', 'spin',
  'spoon', 'spot', 'spring', 'square', 'squash', 'squeak', 'squeaky', 'squeeze', 'squid', 'squirrel', 'stage', 'stand',
  'star', 'start', 'state', 'stay', 'step', 'still', 'stop', 'store', 'story', 'strange', 'street', 'stretch', 'string',
  'strong', 'student', 'study', 'style', 'subject', 'such', 'suddenly', 'sugar', 'summer', 'sun', 'sunset', 'sure',
  'surprise', 'sweater', 'sweet', 'swim', 'swing', 'system', 'table', 'tail', 'take', 'talk', 'tall', 'taste', 'taxi',
  'tea', 'teach', 'teacher', 'team', 'technique', 'tell', 'ten', 'tent', 'text', 'textbook', 'than', 'thank', 'that',
  'the', 'theater', 'their', 'them', 'then', 'there', 'these', 'they', 'thing', 'think', 'this', 'those', 'though',
  'thought', 'three', 'through', 'throw', 'ticket', 'tiger', 'time', 'tiny', 'title', 'to', 'today', 'together',
  'tomorrow', 'tone', 'tonight', 'too', 'tool', 'top', 'toward', 'towel', 'town', 'toy', 'train', 'travel', 'treat',
  'tree', 'trip', 'true', 'try', 'turn', 'turtle', 'twice', 'two', 'type', 'umbrella', 'under', 'understand', 'unique',
  'until', 'up', 'us', 'use', 'useful', 'usually', 'vacation', 'valley', 'value', 'vanilla', 'very', 'view', 'village',
  'visit', 'voice', 'waffle', 'wait', 'wake', 'walk', 'wall', 'waltz', 'wander', 'want', 'warm', 'was', 'wash', 'watch',
  'water', 'wave', 'wax', 'way', 'we', 'wear', 'weather', 'week', 'weekend', 'well', 'went', 'were', 'what', 'wheel',
  'when', 'where', 'whether', 'which', 'while', 'whisker', 'whisper', 'whistle', 'who', 'whole', 'whose', 'why', 'wide',
  'will', 'win', 'wind', 'window', 'wing', 'wink', 'winter', 'wise', 'wish', 'with', 'without', 'wizard', 'woman',
  'wonder', 'wonderful', 'wooden', 'word', 'work', 'world', 'would', 'wrap', 'write', 'writer', 'yarn', 'yawn', 'year',
  'yes', 'yesterday', 'yet', 'you', 'young', 'your', 'zebra', 'zero', 'zigzag', 'zip', 'zipper', 'zone', 'zoo',
];

const NUMBER_SHARE = 0.1;
const COMMA_SHARE = 0.12;
const SENTENCE_ENDS = ['.', '.', '.', '.', '.', '.', '.', '.', '?', '!'];
const SENTENCE_WORDS = { min: 4, max: 11 };
const ENDS_SENTENCE = /[.?!]$/;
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

function createPracticePicker(letters: readonly string[]): (recent: readonly string[]) => string {
  const isOrdinary = (word: string): boolean => !letters.some((letter) => word.includes(letter));
  const practiceWords = ENGLISH.filter((word) => !isOrdinary(word)).map((word) => ({ word, times: letters.map((letter) => word.split(letter).length - 1) }));
  let seen = letters.map(() => 0);

  return (recent) => {
    const ordinary = pickFrom(ENGLISH);
    if (isOrdinary(ordinary) && Math.random() < KEEP_ORDINARY_CHANCE) return ordinary;
    const average = seen.reduce((sum, count) => sum + count, 0) / seen.length;
    const lead = (times: readonly number[]): number => times.reduce((sum, count, index) => sum + count * (seen[index] - average), 0);
    const turns = practiceWords.filter(({ word }) => !recent.includes(word)).map(({ word, times }) => ({ word, times, at: lead(times) + Math.random() * TURN_SPREAD }));
    const next = turns.reduce((first, turn) => (turn.at < first.at ? turn : first));
    seen = seen.map((count, index) => count + next.times[index]);
    return next.word;
  };
}

export function createWordStream(options: WordOptions, dealt: readonly string[] = []): WordStream {
  const pickWord = options.practiceLetters ? createPracticePicker(options.practiceLetters) : () => pickFrom(ENGLISH);
  const last = dealt.at(-1) ?? '';
  let recent = [last.toLowerCase().replace(/[,.?!]$/, '')];
  let sentenceStart = last === '' || ENDS_SENTENCE.test(last);
  let sentenceLeft = sentenceStart ? 0 : pickInt(SENTENCE_WORDS.min, SENTENCE_WORDS.max);

  function pickBase(): string {
    const [previous] = recent;
    let base = previous;
    while (base === previous) {
      if (options.numbers && Math.random() < NUMBER_SHARE) base = makeNumber();
      else base = pickWord(recent);
    }
    recent = [base, ...recent].slice(0, RECENT_WORDS);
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
  if (options.punctuation && !ENDS_SENTENCE.test(words[last])) {
    words[last] = `${words[last].replace(/,$/, '')}.`;
  }
  return words;
}
