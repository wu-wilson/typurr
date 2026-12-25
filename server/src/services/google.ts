import { CodeChallengeMethod, OAuth2Client, gaxios } from 'google-auth-library';
import { randomBytes } from 'node:crypto';

import { config } from '../config';

import type { TokenPayload } from 'google-auth-library';

/** What the account keeps from Google's ID token. */
export interface GoogleProfile {
  sub: string;
  email: string;
  /** Google's `given_name`, or its `name` when there's no given name. */
  name: string | null;
}

/** A sign in on its way: Google's page, and the state and PKCE verifier its answer is checked against. */
interface GoogleSignIn {
  url: string;
  state: string;
  verifier: string;
}

/** An OAuth error code, as Google names a refusal (`access_denied`), which is safe to log. */
export const GOOGLE_ERROR = /^[a-z_]{1,64}$/;

/** Where Google sends sign in back to, listed in Google's console as an authorized redirect URI. */
const REDIRECT_URI = `${config.apiUrl}/api/auth/google/callback`;

/** How long (ms) a request to Google may go unanswered, since the library sets no limit. It tries an unanswered one three times. */
const GOOGLE_TIMEOUT_MS = 10_000;

const client = new OAuth2Client({
  clientId: config.googleClientId,
  clientSecret: config.googleClientSecret,
  redirectUri: REDIRECT_URI,
  transporterOptions: { timeout: GOOGLE_TIMEOUT_MS },
});

/**
 * Whether sign in is on, which takes the client id and its secret.
 * @returns True when both are set
 */
export function isGoogleSignInOn(): boolean {
  return config.googleClientId !== '' && config.googleClientSecret !== '';
}

/**
 * Start a sign in: a one-time state and PKCE verifier, and Google's page asking which account signs in.
 * @returns Google's page, and the state and verifier to keep until it answers
 */
export async function startGoogleSignIn(): Promise<GoogleSignIn> {
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const state = randomBytes(32).toString('base64url');
  const url = client.generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    state,
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
    prompt: 'select_account',
  });
  return { url, state, verifier: codeVerifier };
}

/**
 * Exchange Google's code for the account it signed in, checking the ID token that comes back.
 * @param code - The code Google sent back
 * @param verifier - The PKCE verifier the sign in started with
 * @returns The account's Google id, email and name, or `null` when Google refuses the code or the token, or the token
 *   carries no email. A failure to reach Google or fetch its certificates, a timeout included, throws
 */
export async function finishGoogleSignIn(code: string, verifier: string): Promise<GoogleProfile | null> {
  let idToken: string | null | undefined;
  try {
    ({ id_token: idToken } = (await client.getToken({ code, codeVerifier: verifier })).tokens);
  } catch (err) {
    // An answer means Google refused, and its error code says what: `invalid_grant` is the code, as one used twice or too
    // old, and `invalid_client` our own secret. Anything else got no answer.
    if (err instanceof gaxios.GaxiosError && err.response) {
      const why = GOOGLE_ERROR.test(err.message) ? ` ${err.message}` : '';
      console.warn(`Google refused sign in's code (${err.response.status}${why})`);
      return null;
    }
    throw err;
  }
  let payload: TokenPayload | undefined;
  try {
    payload = idToken ? (await client.verifyIdToken({ idToken, audience: config.googleClientId })).getPayload() : undefined;
  } catch (err) {
    if (err instanceof gaxios.GaxiosError) {
      // Fetching Google's certificates failed, so the token was never checked. The library's message for an error answer is
      // the whole page that came back, so only its status is kept.
      throw err.response ? new Error(`Google's certificates answered ${err.response.status}`) : err;
    }
    // Any other failure is a token Google refuses, which leaves no payload.
  }
  if (!payload?.sub || !payload.email) {
    // The library's messages can quote the token, so only the fact is logged.
    console.warn('Google ID token refused');
    return null;
  }
  return { sub: payload.sub, email: payload.email, name: payload.given_name || payload.name || null };
}
