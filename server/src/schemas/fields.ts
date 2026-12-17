import { z } from 'zod';

/** A cat's id, its lowercase name as in the art's file names (`miso`). */
export const CatIdSchema = z.string().max(32).regex(/^[a-z]+$/);

/** The browser's time zone, only capped in length, since a zone the server can't use is ignored rather than refused. */
export const TimeZoneSchema = z.string().max(64);
