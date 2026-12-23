import { z } from 'zod';

import { MODE_LENGTHS } from '../constants';

/** Body of `PUT /api/me/settings`: each key sets a choice, a null removes it, and unknown keys are dropped. */
export const SettingsPatchBodySchema = z.object({
  // Reduce motion and Sound stay on the device, so they aren't here.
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

/** A patch of settings, null removing a key. */
export type SettingsPatch = z.infer<typeof SettingsPatchBodySchema>['settings'];
