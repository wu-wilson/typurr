import { query } from './db';

import { HttpError } from '../lib/httpError';

import type { SettingsPatch } from '../schemas/settingsPatchBody';

/**
 * Patch an account's settings key by key, so two devices changing different settings never overwrite each other.
 * @param userId - The account
 * @param patch - The keys to set, and a null for each to remove
 * @returns Resolves once the patch is stored, or a thrown public 401 when the account was deleted meanwhile
 */
export async function patchSettings(userId: number, patch: SettingsPatch): Promise<void> {
  const entries = Object.entries(patch);
  const set = Object.fromEntries(entries.filter(([, value]) => value !== null));
  const removed = entries.filter(([, value]) => value === null).map(([key]) => key);
  const { rowCount } = await query('UPDATE users SET settings = (settings || $2::jsonb) - $3::text[] WHERE id = $1', [
    userId,
    JSON.stringify(set),
    removed,
  ]);
  // An account deleted on another device mid-request answers like any ended session.
  if (rowCount === 0) throw new HttpError(401, 'Not signed in');
}
