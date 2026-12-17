import { OAuth2Client, gaxios } from 'google-auth-library';

import { config } from '../config';

import { HttpError } from '../lib/httpError';

import type { TokenPayload } from 'google-auth-library';

/** What the account keeps from a Google ID token. */
export interface GoogleProfile {
  sub: string;
  email: string;
  /** Google's `given_name`, or its `name` when there's no given name. */
  name: string | null;
}

/** No client secret: verifying an ID token needs only Google's public certificates. */
const client = new OAuth2Client();

/**
 * Verify a Google ID token against `config.googleClientId`, which the caller makes sure is set.
 * @param credential - The ID token Google's button gave the browser
 * @returns The account's Google id, email and name, or `null` when the token is invalid, expired, for another client,
 *   or carries no email. A failure to reach Google throws a public 503
 */
export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile | null> {
  let payload: TokenPayload | undefined;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: config.googleClientId });
    payload = ticket.getPayload();
  } catch (err) {
    // Fetching Google's certificates failed, so the token was never checked.
    if (err instanceof gaxios.GaxiosError) throw new HttpError(503, 'Sign in is unavailable right now. Try again soon.', err);
    // Any other failure is a token Google refuses, which leaves no payload.
  }
  if (!payload?.sub || !payload.email) {
    // The library's messages can quote the token, so only the fact is logged.
    console.warn('Google ID token refused');
    return null;
  }
  return { sub: payload.sub, email: payload.email, name: payload.given_name || payload.name || null };
}
