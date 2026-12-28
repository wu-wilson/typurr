import { z } from 'zod';

export const CatIdSchema = z.string().max(32).regex(/^[a-z]+$/);
export const TimeZoneSchema = z.string().max(64);
export const WordListSchema = z.enum(['english', 'english_1k']);

export type WordList = z.infer<typeof WordListSchema>;
