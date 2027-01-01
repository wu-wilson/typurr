import { z } from 'zod';

import { MAX_WPM, MODE_LENGTHS, TIME_TEST_SLACK_MS, WORDS_TEST_MS } from '../constants';

const MAX_WORDS = 2600;
const LONGEST_TIME_TEST_SECONDS = Math.max(...MODE_LENGTHS.time) + TIME_TEST_SLACK_MS / 1000;
const MAX_SPEED = MAX_WPM * LONGEST_TIME_TEST_SECONDS;

const WordSchema = z.string().regex(/^(?:[A-Za-z][a-z]{0,10}|0|[1-9]\d{0,3})[,.?!]?$/);

export const ChallengeBodySchema = z.object({
  clientId: z.uuid(),
  words: z.array(WordSchema).min(1).max(MAX_WORDS),
  speeds: z
    .array(z.number().int().min(0).max(MAX_SPEED))
    .min(1)
    .max(WORDS_TEST_MS.max / 1000),
});

export type ChallengeInput = z.infer<typeof ChallengeBodySchema>;
