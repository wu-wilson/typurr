import dotenv from 'dotenv';
dotenv.config({ quiet: true });

const production = process.env.NODE_ENV === 'production';

function parseIntEnv(value: string | undefined, fallback: number): number {
  const parsed = value?.trim() ? Number(value) : NaN;
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

function required(name: string, localDefault: string): string {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (!production) return localDefault;
  console.error(`Failed to start Typurr API: ${name} is required in production`);
  process.exit(1);
}

const port = parseIntEnv(process.env.PORT, 3001);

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
  sessionDays: parseIntEnv(process.env.SESSION_DAYS, 180),
  writeRateLimitPerHour: parseIntEnv(process.env.WRITE_RATE_LIMIT_PER_HOUR, 1000),
  signInRateLimitPerHour: parseIntEnv(process.env.SIGN_IN_RATE_LIMIT_PER_HOUR, 100),
  readRateLimitPerHour: parseIntEnv(process.env.READ_RATE_LIMIT_PER_HOUR, 1000),
  exportRateLimitPerHour: parseIntEnv(process.env.EXPORT_RATE_LIMIT_PER_HOUR, 5),
} as const;
