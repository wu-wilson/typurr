import { query, transaction } from './db';
import { countKibble, lockUser } from './users';

export interface Gift {
  id: number;
  amount: number;
  message: string | null;
}

export interface GiftRecord {
  amount: number;
  message: string | null;
  givenAt: string;
  claimedAt: string | null;
}

interface Claim {
  gift: Gift;
  kibble: number;
}

const RECEIVED = 'users u JOIN kibble_gifts g ON g.user_id = u.id OR (g.user_id IS NULL AND g.given_at >= u.created_at)';

export async function loadUnclaimedGifts(userId: number): Promise<Gift[]> {
  const { rows } = await query<Gift>(
    `SELECT g.id, g.amount, g.message FROM ${RECEIVED}
      WHERE u.id = $1 AND NOT EXISTS (SELECT 1 FROM kibble_gift_claims c WHERE c.user_id = u.id AND c.gift_id = g.id)
      ORDER BY g.given_at, g.id`,
    [userId],
  );
  return rows;
}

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

export async function claimGift(userId: number, giftId: number): Promise<Claim | null> {
  return transaction(async () => {
    await lockUser(userId);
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
