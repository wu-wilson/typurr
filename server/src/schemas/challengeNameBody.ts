import { z } from 'zod';

import { CHOSEN_NAME, tidyName } from '../lib/shownName';

const MAX_UNTIDY_LENGTH = 200;

export const ChallengeNameBodySchema = z.object({
  name: z.string().max(MAX_UNTIDY_LENGTH).overwrite(tidyName).regex(CHOSEN_NAME),
});
