import { z } from 'zod';

import { MODE_LENGTHS } from '../constants';

export const SettingsPatchBodySchema = z.object({
  settings: z.object({
    defaultTest: z
      .discriminatedUnion('mode', [
        z.object({ mode: z.literal('time'), length: z.literal(MODE_LENGTHS.time) }),
        z.object({ mode: z.literal('words'), length: z.literal(MODE_LENGTHS.words) }),
      ])
      .nullable()
      .optional(),
    quickRestart: z.enum(['tab', 'off']).nullable().optional(),
    caret: z.enum(['line', 'block', 'under']).nullable().optional(),
    timeLeft: z.enum(['number', 'bar', 'off']).nullable().optional(),
    liveSpeed: z.boolean().nullable().optional(),
    textSize: z.enum(['s', 'm', 'l']).nullable().optional(),
  }),
});

export type SettingsPatch = z.infer<typeof SettingsPatchBodySchema>['settings'];
