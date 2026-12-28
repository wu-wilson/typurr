import { z } from 'zod';

import { WordListSchema } from './fields';

import { MODE_LENGTHS, WORDS_TEST_MS } from '../constants';

const MAX_CHARS = 200_000;
const MAX_KEYS = 200;
const TEXT_JSONB_CAN_STORE = /^[^\p{Cc}\p{Cs}]+$/u;

const CountSchema = z.number().int().min(0).max(MAX_CHARS);
const KeySchema = z.string().min(1).max(8).regex(TEXT_JSONB_CAN_STORE);

export const TestInputSchema = z
  .object({
    clientId: z.uuid(),
    mode: z.enum(['time', 'words']),
    length: z.number().int(),
    punctuation: z.boolean(),
    numbers: z.boolean(),
    wordList: WordListSchema,
    durationMs: z.number().int().min(1).max(WORDS_TEST_MS.max),
    correctChars: CountSchema,
    incorrectChars: CountSchema,
    extraChars: CountSchema,
    missedChars: CountSchema,
    consistency: z.number().min(0).max(100),
    keyCounts: z
      .record(KeySchema, z.tuple([CountSchema, CountSchema]))
      .refine((keys) => Object.keys(keys).length <= MAX_KEYS),
  })
  .refine((test) => MODE_LENGTHS[test.mode].some((length) => length === test.length));

export type TestInput = z.infer<typeof TestInputSchema>;
