import { z } from 'zod';

import { CHALLENGE_ID } from '../lib/challengeId';

export const ChallengeParamsSchema = z.object({
  id: z.string().regex(CHALLENGE_ID),
});
