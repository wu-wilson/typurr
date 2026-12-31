import { z } from 'zod';

import { CHOSEN_NAME, MAX_UNTIDY_LENGTH, tidyName } from '../lib/shownName';

export const ChallengeNameBodySchema = z.object({
  name: z.string().max(MAX_UNTIDY_LENGTH, { abort: true }).overwrite(tidyName).regex(CHOSEN_NAME),
});
