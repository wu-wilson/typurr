import cors from 'cors';

import { ACCOUNT_HEADER } from './session';
import { config } from '../config';

const PREFLIGHT_MAX_AGE_SECONDS = 2 * 60 * 60;

export const corsPolicy = cors({
  origin: config.allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type'],
  exposedHeaders: [ACCOUNT_HEADER],
  maxAge: PREFLIGHT_MAX_AGE_SECONDS,
});
