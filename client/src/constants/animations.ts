/** A cat's idle loop (ms): 1100 and 800 three times, then the blink. Matches `cat-idle` in index.css. */
export const CAT_IDLE_MS = 5920;

/** A cat's nap loop (ms), 1400 each way. Matches `cat-nap` in index.css. */
export const CAT_NAP_MS = 2800;

/** How long a number takes to count up (ms): a gift's quantity on its tile, and the header's kibble as the gift lands. */
export const COUNT_MS = 400;

/** When each beat of a gift lands, from the gift coming onto the card (ms): whole from `done`, or from `message` without one. */
export const GIFT_BEATS = { tile: 200, count: 350, glint: 650, message: 900, done: 1250 } as const;
