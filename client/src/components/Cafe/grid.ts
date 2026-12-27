export const GRID = 'grid grid-cols-3 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(max(103px,calc((100%-90px)/10)),1fr))]';

const TILE_MIN = 103;
const TILE_GAP = 10;
const MOST_ACROSS = 10;

const PAGE_GAP = 24;
const PAGE_MIN = 320;

export function gridBesidePage(row: number): number {
  const across = Math.min(MOST_ACROSS, Math.floor((row + TILE_GAP) / (TILE_MIN + TILE_GAP)));
  const tile = (row - TILE_GAP * (across - 1)) / across;
  const beside = Math.floor((row - PAGE_GAP - PAGE_MIN + TILE_GAP) / (tile + TILE_GAP));
  return beside * (tile + TILE_GAP) - TILE_GAP;
}
