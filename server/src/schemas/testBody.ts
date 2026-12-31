import { z } from 'zod';

import { ChallengeBodySchema } from './challengeBody';
import { ChallengeParamsSchema } from './challengeParams';
import { TimeZoneSchema } from './fields';
import { TestInputSchema } from './testInput';

import { speedsFit, wordsFit } from '../lib/challengeInput';

const { id } = ChallengeParamsSchema.shape;
const { words, speeds } = ChallengeBodySchema.shape;

const AnswerSchema = z.object({ id, speeds });
const RematchSchema = z.object({ rematchOf: id, words, speeds });

export const TestBodySchema = z
  .object({
    test: TestInputSchema,
    timeZone: TimeZoneSchema,
    challenge: z.union([AnswerSchema, RematchSchema]).optional(),
  })
  .refine(({ test, challenge }) => challenge === undefined || speedsFit(challenge.speeds, test.durationMs))
  .refine(({ test, challenge }) => challenge === undefined || 'id' in challenge || wordsFit(challenge.words, test));

export type AnswerInput = z.infer<typeof AnswerSchema>;
export type RematchInput = z.infer<typeof RematchSchema>;
