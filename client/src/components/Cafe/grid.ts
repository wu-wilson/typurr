/** The grid's columns: 3 on a phone, and from desktop up as many 103px tiles as fit with 10px gaps, at most 10. */
export const GRID = 'grid grid-cols-3 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(max(103px,calc((100%_-_90px)/10)),1fr))]';

/** A tile's least width, the gap between tiles and the most tiles a row holds, the numbers `GRID` is written with. */
const TILE_MIN = 103;
const TILE_GAP = 10;
const MOST_ACROSS = 10;

/** The gap between the grid and a cat's page beside it, the row's `md:gap-6`, and the least width the page keeps. */
const PAGE_GAP = 24;
const PAGE_MIN = 320;

/**
 * The grid's width beside a cat's page: as many tiles as leave the page room, each as wide as the full row makes it.
 * @param row - The width the grid and the page share, in px
 * @returns The grid's width in px, so its tiles keep their size as the page opens and closes
 */
export function gridBesidePage(row: number): number {
  const across = Math.min(MOST_ACROSS, Math.floor((row + TILE_GAP) / (TILE_MIN + TILE_GAP)));
  const tile = (row - TILE_GAP * (across - 1)) / across;
  const beside = Math.floor((row - PAGE_GAP - PAGE_MIN + TILE_GAP) / (tile + TILE_GAP));
  return beside * (tile + TILE_GAP) - TILE_GAP;
}
