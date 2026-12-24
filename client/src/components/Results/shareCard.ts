import { poseArt } from '../common/CatSprite';

import { art } from '../../lib/art';
import { mix } from '../../lib/color';
import { formatPercent, formatSpeed } from '../../lib/format';

import { API_TIMEOUT_MS } from '../../constants/config';
import { formatLength, withExtras } from '../../constants/typing';

import type { TestKind } from '../../types/test';

/** The card's size. The 630 square from x 285 is the safe area: logo, number and cat all sit inside it. */
const WIDTH = 1200;
const HEIGHT = 630;

/** Where the room's layers start, from the top (px): the wainscot's rail and panel, the skirting and the floor. */
const ROOM = { rail: 332, panel: 344, skirting: 488, floor: 500 };

/** How much of its color a line on the wainscot or the floor keeps, 0 to 1, so it reads in every look. */
const SHADE = { best: 0.9, date: 0.46 };

/** The card's two faces, each with the fallbacks the page's own text falls back to. */
const SANS = 'Lexend, system-ui, sans-serif';
const MONO = '"Chivo Mono", ui-monospace, monospace';

/** The fonts the card draws with, loaded before it draws. */
const FONT = {
  brand: `600 26px ${SANS}`,
  number: `300 168px ${MONO}`,
  unit: `400 26px ${SANS}`,
  line: `400 22px ${SANS}`,
  best: `500 18px ${SANS}`,
  date: `400 18px ${SANS}`,
};

/** What the card shows: the essentials only, with no URL and no call to action. */
export interface ShareCard {
  wpm: number;
  accuracy: number;
  kind: TestKind;
  best: boolean;
  /** The worn cat, drawn cheering for a best and sitting otherwise. Null draws the gray room with no cat. */
  catId: string | null;
  /** ISO time it finished. */
  finishedAt: string;
}

/**
 * Reads a color from its custom property on `:root`.
 * @param name - The property's name, without its dashes
 * @returns The color
 */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/**
 * Reads one of the room's colors from the classes that paint it, so it follows the worn look as the room does.
 * @param className - The classes
 * @returns Their background color, the look's own under forced colors too, since the picture is for anyone
 */
function roomColor(className: string): string {
  const probe = document.createElement('div');
  probe.className = `${className} forced-color-adjust-none`;
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

/**
 * Sets the fill to a color darkened toward black.
 * @param context - The card's canvas
 * @param color - The color, with no transparency
 * @param shade - How much of it stays, 0 to 1
 */
function fillDarker(context: CanvasRenderingContext2D, color: string, shade: number): void {
  context.fillStyle = color;
  // A canvas reads a solid color back as `#rrggbb`, however it was written.
  context.fillStyle = mix(String(context.fillStyle), '#000000', shade);
}

/**
 * Loads an image and waits until it can draw.
 * @param src - Its path
 * @returns The image, or rejects when it fails to load
 */
async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/**
 * Waits for the card's fonts and art, failing once that outlasts `API_TIMEOUT_MS`, as a stalled connection would.
 * @param wait - The loads
 * @returns What they load, or rejects once they're late
 */
function inTime<T>(wait: Promise<T>): Promise<T> {
  let timer = 0;
  const late = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error("The card's fonts and art took too long to load")), API_TIMEOUT_MS);
  });
  return Promise.race([wait, late]).finally(() => window.clearTimeout(timer));
}

/** The furniture the card draws. */
interface RoomArt {
  monstera: HTMLImageElement;
  bookshelf: HTMLImageElement;
  rug: HTMLImageElement;
}

/**
 * Draws the room in its palette: the wall, the wainscot, the floor, furniture and the cat.
 * @param context - The card's canvas
 * @param room - The classes that paint the room, in the worn look or gray
 * @param art - The furniture
 * @param cat - The worn cat's pose, or nothing before the first cat
 */
function drawRoom(context: CanvasRenderingContext2D, room: string, { monstera, bookshelf, rug }: RoomArt, cat: HTMLImageElement | undefined): void {
  context.fillStyle = roomColor(`${room} bg-room-wall`);
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = roomColor(`${room} bg-room-wainscot`);
  context.fillRect(0, ROOM.panel, WIDTH, ROOM.skirting - ROOM.panel);
  context.fillStyle = roomColor(`${room} bg-room-rail`);
  context.fillRect(0, ROOM.rail, WIDTH, ROOM.panel - ROOM.rail);
  context.fillStyle = roomColor(`${room} bg-room-skirting`);
  context.fillRect(0, ROOM.skirting, WIDTH, ROOM.floor - ROOM.skirting);
  context.fillStyle = roomColor(`${room} bg-room-floor`);
  context.fillRect(0, ROOM.floor, WIDTH, HEIGHT - ROOM.floor);
  context.drawImage(monstera, 72, 296, 144, 204);
  context.drawImage(bookshelf, 1000, 224, 168, 276);
  context.drawImage(rug, 584, 496, 384, 72);
  if (cat) context.drawImage(cat, 680, 316, 192, 192);
}

/**
 * Draws the words: the logo, the number, accuracy and length, a best in words, and the date.
 * @param context - The card's canvas
 * @param card - What the card shows
 * @param room - The room's classes, whose skirting, darkened, colors the date on the floor
 * @param logo - The logo's mark
 */
function drawWords(context: CanvasRenderingContext2D, card: ShareCard, room: string, logo: HTMLImageElement): void {
  // Each y is a baseline, which every browser places alike. Safari takes `top` from higher over the letters, which would
  // drop the number onto its wpm.
  context.drawImage(logo, 300, 76, 32, 32);
  context.fillStyle = token('ink');
  context.font = FONT.brand;
  context.fillText('typurr', 342, 100);
  context.font = FONT.number;
  context.letterSpacing = '-4px';
  context.fillText(formatSpeed(card.wpm), 300, 251);
  context.letterSpacing = '0px';
  context.fillStyle = token('ink-3');
  context.font = FONT.unit;
  context.fillText('wpm', 300, 313);
  context.fillStyle = token('ink');
  context.font = FONT.line;
  context.fillText(`${formatPercent(card.accuracy)} accuracy, ${formatLength(card.kind)}`, 300, 373);
  if (card.best) {
    fillDarker(context, token('acc-t'), SHADE.best);
    context.font = FONT.best;
    context.fillText(`New best at ${formatLength(card.kind)}`, 300, 408);
    // Punctuation and numbers go on a line of their own, clear of the cat.
    context.fillText(withExtras(card.kind).trim(), 300, 432);
  }
  fillDarker(context, roomColor(`${room} bg-room-skirting`), SHADE.date);
  context.font = FONT.date;
  context.fillText(new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(card.finishedAt)), 300, 574);
}

/**
 * Draws a result's 1200 by 630 share card in the worn cat's look, with the cafe behind.
 * @param card - What the card shows
 * @returns The card as a PNG, or rejects if the art or the canvas fails, or the fonts and art outlast `API_TIMEOUT_MS`,
 *   which leaves the result itself untouched
 */
export async function drawShareCard(card: ShareCard): Promise<Blob> {
  const sources = [art('cafe/monstera.svg'), art('cafe/bookshelf.svg'), art('cafe/rug.svg'), art('brand/logo-mark.svg')];
  if (card.catId) sources.push(poseArt(card.catId, card.best ? 'happy' : 'sit'));
  // A face that failed to load stays failed, so the card draws in its fallback, as the page does, rather than fail
  // every Try again.
  const fonts = Promise.all(Object.values(FONT).map((font) => document.fonts.load(font).catch(() => [])));
  // Only a card with a cat loads a fifth image.
  const [, [monstera, bookshelf, rug, logo, cat]] = await inTime(Promise.all([fonts, Promise.all(sources.map(loadImage))]));
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser has no canvas to draw the card on');
  context.imageSmoothingEnabled = false;
  // The room wears the worn cat's look, and is gray with no cat.
  const room = card.catId ? 'room' : 'room room-gray';
  drawRoom(context, room, { monstera, bookshelf, rug }, cat);
  drawWords(context, card, room, logo);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card couldn't be made into a PNG"))), 'image/png');
  });
}
