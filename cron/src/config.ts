import dotenv from 'dotenv';
dotenv.config({ quiet: true });

const LOCAL_DATABASE_URL = 'postgresql://localhost:5432/typurr';

function databaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return url;
  if (process.env.NODE_ENV !== 'production') return LOCAL_DATABASE_URL;
  console.error('Cleanup failed: DATABASE_URL is required in production');
  process.exit(1);
}

export const config = {
  databaseUrl: databaseUrl(),
} as const;
