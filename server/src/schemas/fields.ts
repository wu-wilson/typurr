import { z } from 'zod';

export const CatIdSchema = z.string().max(32).regex(/^[a-z]+$/);

export const TimeZoneSchema = z.string().max(64);
