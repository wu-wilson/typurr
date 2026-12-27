import { query } from './db';

import { HttpError } from '../lib/httpError';

import type { SettingsPatch } from '../schemas/settingsPatchBody';

export async function patchSettings(userId: number, patch: SettingsPatch): Promise<void> {
  const entries = Object.entries(patch);
  const set = Object.fromEntries(entries.filter(([, value]) => value !== null));
  const removed = entries.filter(([, value]) => value === null).map(([key]) => key);
  const { rowCount } = await query('UPDATE users SET settings = (settings || $2::jsonb) - $3::text[] WHERE id = $1', [
    userId,
    JSON.stringify(set),
    removed,
  ]);
  if (rowCount === 0) throw new HttpError(401, 'Not signed in');
}
