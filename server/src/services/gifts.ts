import { query, transaction } from './db';
import { countKibble, lockUser } from './users';

/** A gift of kibble as the API sends it. */
export interface Gift {
  id: number;
  amount: number;
  /** The note it came with, or `null` when there's none. */
  message: string | null;
}

/** A gift as the account's file holds it, claimed or not. */
export interface GiftRecord {
  amount: number;
  message: string | null;
  /** ISO 8601, UTC. */
  givenAt: string;
  /** ISO 8601, UTC, or `null` while it waits. */
  claimedAt: string | null;
}

/** What claiming a gift answers: the gift, and the balance after it. */
interface Claim {
  gift: Gift;
  kibble: number;
}

/** An account (`u`) and the gifts it received (`g`): its own, and those to everyone given since it was made. */
const RECEIVED = 'users u JOIN kibble_gifts g ON g.user_id = u.id OR (g.user_id IS NULL AND g.given_at >= u.created_at)';

/**
 * Load the gifts an account hasn't claimed yet.
 * @param userId - The account
 * @returns Its own and everyone's since it was made, oldest given first
 */
export async function loadUnclaimedGifts(userId: number): Promise<Gift[]> {
  const { rows } = await query<Gift>(
    `SELECT g.id, g.amount, g.message FROM ${RECEIVED}
      WHERE u.id = $1 AND NOT EXISTS (SELECT 1 FROM kibble_gift_claims c WHERE c.user_id = u.id AND c.gift_id = g.id)
      ORDER BY g.given_at, g.id`,
    [userId],
  );
  return rows;
}

/**
 * Load every gift an account received, for its file.
 * @param userId - The account
 * @returns Its own and everyone's since it was made, claimed or not, oldest given first
 */
export async function loadReceivedGifts(userId: number): Promise<GiftRecord[]> {
  const { rows } = await query<{ amount: number; message: string | null; given_at: Date; claimed_at: Date | null }>(
    `SELECT g.amount, g.message, g.given_at, c.claimed_at FROM ${RECEIVED}
       LEFT JOIN kibble_gift_claims c ON c.user_id = u.id AND c.gift_id = g.id
      WHERE u.id = $1
      ORDER BY g.given_at, g.id`,
    [userId],
  );
  return rows.map((row) => ({
    amount: row.amount,
    message: row.message,
    givenAt: row.given_at.toISOString(),
    claimedAt: row.claimed_at?.toISOString() ?? null,
  }));
}

/**
 * Claim a gift under the account's lock, so its kibble counts once however often it's asked.
 * @param userId - The account
 * @param giftId - The gift, which must be the account's own or one to everyone given since it was made
 * @returns The gift with the balance after it, the same again for a gift already claimed, `null` for any other id, or
 *   a thrown public 401 when the account was deleted meanwhile
 */
export async function claimGift(userId: number, giftId: number): Promise<Claim | null> {
  return transaction(async () => {
    await lockUser(userId);
    // KEY SHARE holds the gift until the claim commits, so it can't be deleted meanwhile, and one deleted already is gone.
    const { rows } = await query<Gift>(
      `SELECT g.id, g.amount, g.message FROM ${RECEIVED} WHERE u.id = $1 AND g.id = $2 FOR KEY SHARE OF g`,
      [userId, giftId],
    );
    if (rows.length === 0) return null;
    await query(
      'INSERT INTO kibble_gift_claims (user_id, gift_id) VALUES ($1, $2) ON CONFLICT (user_id, gift_id) DO NOTHING',
      [userId, giftId],
    );
    return { gift: rows[0], kibble: await countKibble(userId) };
  });
}
