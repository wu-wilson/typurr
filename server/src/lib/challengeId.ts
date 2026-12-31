import { randomInt } from 'node:crypto';

const NO_LOOKALIKES = 'abcdefghjkmnpqrstuvwxyz23456789';
const LENGTH = 10;

export const CHALLENGE_ID = new RegExp(`^[${NO_LOOKALIKES}]{${LENGTH}}$`);

export function makeChallengeId(): string {
  return Array.from({ length: LENGTH }, () => NO_LOOKALIKES[randomInt(NO_LOOKALIKES.length)]).join('');
}
