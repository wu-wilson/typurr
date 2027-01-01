import { z } from 'zod';

import { lengthFitsMode } from './fields';

import { MODES, WORDS_TEST_MS } from '../constants';

const MAX_CHARS = 200_000;

const CountSchema = z.number().int().min(0).max(MAX_CHARS);
const KeySchema = z.string().regex(/^[ -~]$/);

export const TestInputSchema = z
  .object({
    clientId: z.uuid(),
    mode: z.enum(MODES),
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
    keyCounts: z.record(KeySchema, z.tuple([CountSchema, CountSchema])),
  })
  .refine(lengthFitsMode);

export type TestInput = z.infer<typeof TestInputSchema>;
export type TestKind = Pick<TestInput, 'mode' | 'length' | 'punctuation' | 'numbers'>;
