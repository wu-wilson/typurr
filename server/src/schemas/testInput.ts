import { z } from 'zod';

import { MODE_LENGTHS, WORDS_TEST_MS } from '../constants';

/** The most any character count can be: an hour at 500 raw, with room to spare. */
const MAX_CHARS = 200_000;

/** The most distinct keys one test records. */
const MAX_KEYS = 200;

/** A whole number count, capped so nothing the server computes from it can overflow. */
const CountSchema = z.number().int().min(0).max(MAX_CHARS);

/** An expected character. jsonb can't hold a NUL or a lone surrogate, so control and surrogate code points are refused. */
const KeySchema = z.string().min(1).max(8).regex(/^[^\p{Cc}\p{Cs}]+$/u);

/** A test as the browser sends it the moment it ends, before the plausibility checks. The server's clock is its finish time. */
export const TestInputSchema = z
  .object({
    clientId: z.uuid(),
    mode: z.enum(['time', 'words']),
    length: z.number().int(),
    punctuation: z.boolean(),
    numbers: z.boolean(),
    wordList: z.literal('english'),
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

/** A test as the browser sends it. */
export type TestInput = z.infer<typeof TestInputSchema>;
