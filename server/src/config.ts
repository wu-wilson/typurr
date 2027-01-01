import dotenv from 'dotenv';
dotenv.config({ quiet: true });

const production = process.env.NODE_ENV === 'production';

function refuseToStart(reason: string): never {
  console.error(`Failed to start Typurr API: ${reason}`);
  process.exit(1);
}

function positiveInteger(name: string, fallback: number): number {
  const value = process.env[name]?.trim();
  if (!value) return fallback;
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 1) return parsed;
  refuseToStart(`${name} has to be a positive whole number`);
}

function required(name: string, localDefault: string): string {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (!production) return localDefault;
  refuseToStart(`${name} is required in production`);
}

const port = positiveInteger('PORT', 3001);

export const config = {
  production,
  port,
  apiUrl: required('API_URL', `http://localhost:${port}`),
  databaseUrl: required('DATABASE_URL', 'postgresql://localhost:5432/typurr'),
  allowedOrigins: required('ALLOWED_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
  googleClientId: required('GOOGLE_CLIENT_ID', ''),
  googleClientSecret: required('GOOGLE_CLIENT_SECRET', ''),
  sessionDays: positiveInteger('SESSION_DAYS', 180),
  writeRateLimitPerHour: positiveInteger('WRITE_RATE_LIMIT_PER_HOUR', 1000),
  signInRateLimitPerHour: positiveInteger('SIGN_IN_RATE_LIMIT_PER_HOUR', 100),
  readRateLimitPerHour: positiveInteger('READ_RATE_LIMIT_PER_HOUR', 1000),
  exportRateLimitPerHour: positiveInteger('EXPORT_RATE_LIMIT_PER_HOUR', 5),
} as const;
