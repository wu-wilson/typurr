import cors from 'cors';

import { config } from '../config';

/** How long a browser may cache a preflight, in seconds. Chrome caps it at two hours. */
const PREFLIGHT_MAX_AGE_SECONDS = 2 * 60 * 60;

/**
 * Build the CORS middleware from `config.allowedOrigins`, with credentials so the session cookie travels.
 * @returns Configured `cors` middleware
 */
export const createCorsMiddleware = () =>
  cors({
    origin: config.allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    maxAge: PREFLIGHT_MAX_AGE_SECONDS,
  });
