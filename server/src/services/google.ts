import { CodeChallengeMethod, OAuth2Client, gaxios } from 'google-auth-library';
import { randomBytes } from 'node:crypto';

import { config } from '../config';

import type { TokenPayload } from 'google-auth-library';

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string | null;
}

interface GoogleSignIn {
  url: string;
  state: string;
  verifier: string;
}

export const GOOGLE_ERROR_CODE = /^[a-z_]{1,64}$/;

const REDIRECT_URI = `${config.apiUrl}/api/auth/google/callback`;
const GOOGLE_TIMEOUT_MS = 10_000;

const client = new OAuth2Client({
  clientId: config.googleClientId,
  clientSecret: config.googleClientSecret,
  redirectUri: REDIRECT_URI,
  transporterOptions: { timeout: GOOGLE_TIMEOUT_MS },
});

export function isGoogleSignInOn(): boolean {
  return config.googleClientId !== '' && config.googleClientSecret !== '';
}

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

async function verifyIdToken(idToken: string): Promise<TokenPayload | undefined> {
  try {
    return (await client.verifyIdToken({ idToken, audience: config.googleClientId })).getPayload();
  } catch (err) {
    const certificatesUnavailable = err instanceof gaxios.GaxiosError;
    if (!certificatesUnavailable) return undefined;
    throw err.response ? new Error(`Google's certificates answered ${err.response.status}`) : err;
  }
}

export async function finishGoogleSignIn(code: string, verifier: string): Promise<GoogleProfile | null> {
  let idToken: string | null | undefined;
  try {
    ({ id_token: idToken } = (await client.getToken({ code, codeVerifier: verifier })).tokens);
  } catch (err) {
    if (err instanceof gaxios.GaxiosError && err.response) {
      const why = GOOGLE_ERROR_CODE.test(err.message) ? ` ${err.message}` : '';
      console.warn(`Google refused sign in's code (${err.response.status}${why})`);
      return null;
    }
    throw err;
  }
  const payload = idToken ? await verifyIdToken(idToken) : undefined;
  if (!payload?.sub || !payload.email) {
    console.warn('Google ID token refused');
    return null;
  }
  return { sub: payload.sub, email: payload.email, name: payload.given_name || payload.name || null };
}
