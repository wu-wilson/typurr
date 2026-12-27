import { poseArt } from '../common/CatSprite';

import { art } from '../../lib/art';
import { mix } from '../../lib/color';
import { formatPercent, formatSpeed } from '../../lib/format';

import { API_TIMEOUT_MS } from '../../constants/config';
import { formatLength, withExtras } from '../../constants/typing';

import type { TestKind } from '../../types/test';

const WIDTH = 1200;
const HEIGHT = 630;

const ROOM_TOP = { rail: 332, panel: 344, skirting: 488, floor: 500 };
const TEXT_LEFT = 300;
const BASELINE = { brand: 100, number: 251, unit: 313, line: 373, best: 408, extras: 432, date: 574 };
const COLOR_KEPT = { best: 0.9, date: 0.46 };

const SANS = 'Lexend, system-ui, sans-serif';
const MONO = '"Chivo Mono", ui-monospace, monospace';

const FONT = {
  brand: `600 26px ${SANS}`,
  number: `300 168px ${MONO}`,
  unit: `400 26px ${SANS}`,
  line: `400 22px ${SANS}`,
  best: `500 18px ${SANS}`,
  date: `400 18px ${SANS}`,
};

export interface ShareCard {
  wpm: number;
  accuracy: number;
  kind: TestKind;
  best: boolean;
  catId: string | null;
  finishedAt: string;
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

function roomColor(className: string): string {
  const probe = document.createElement('div');
  probe.className = `${className} forced-color-adjust-none`;
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

function toHex(context: CanvasRenderingContext2D, color: string): string {
  context.fillStyle = color;
  return String(context.fillStyle);
}

function fillDarker(context: CanvasRenderingContext2D, color: string, kept: number): void {
  context.fillStyle = mix(toHex(context, color), '#000000', kept);
}

function loadFontOrFallBack(font: string): Promise<FontFace[]> {
  return document.fonts.load(font).catch(() => []);
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

function inTime<T>(wait: Promise<T>): Promise<T> {
  let timer = 0;
  const late = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error("The card's fonts and art took too long to load")), API_TIMEOUT_MS);
  });
  return Promise.race([wait, late]).finally(() => window.clearTimeout(timer));
}

interface RoomArt {
  monstera: HTMLImageElement;
  bookshelf: HTMLImageElement;
  rug: HTMLImageElement;
}

function drawRoom(context: CanvasRenderingContext2D, room: string, { monstera, bookshelf, rug }: RoomArt, cat: HTMLImageElement | undefined): void {
  context.fillStyle = roomColor(`${room} bg-room-wall`);
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = roomColor(`${room} bg-room-wainscot`);
  context.fillRect(0, ROOM_TOP.panel, WIDTH, ROOM_TOP.skirting - ROOM_TOP.panel);
  context.fillStyle = roomColor(`${room} bg-room-rail`);
  context.fillRect(0, ROOM_TOP.rail, WIDTH, ROOM_TOP.panel - ROOM_TOP.rail);
  context.fillStyle = roomColor(`${room} bg-room-skirting`);
  context.fillRect(0, ROOM_TOP.skirting, WIDTH, ROOM_TOP.floor - ROOM_TOP.skirting);
  context.fillStyle = roomColor(`${room} bg-room-floor`);
  context.fillRect(0, ROOM_TOP.floor, WIDTH, HEIGHT - ROOM_TOP.floor);
  context.drawImage(monstera, 72, 296, 144, 204);
  context.drawImage(bookshelf, 1000, 224, 168, 276);
  context.drawImage(rug, 584, 496, 384, 72);
  if (cat) context.drawImage(cat, 680, 316, 192, 192);
}

function drawWords(context: CanvasRenderingContext2D, card: ShareCard, room: string, logo: HTMLImageElement): void {
  context.drawImage(logo, TEXT_LEFT, 76, 32, 32);
  context.fillStyle = token('ink');
  context.font = FONT.brand;
  context.fillText('typurr', TEXT_LEFT + 42, BASELINE.brand);
  context.font = FONT.number;
  context.letterSpacing = '-4px';
  context.fillText(formatSpeed(card.wpm), TEXT_LEFT, BASELINE.number);
  context.letterSpacing = '0px';
  context.fillStyle = token('ink-3');
  context.font = FONT.unit;
  context.fillText('wpm', TEXT_LEFT, BASELINE.unit);
  context.fillStyle = token('ink');
  context.font = FONT.line;
  context.fillText(`${formatPercent(card.accuracy)} accuracy, ${formatLength(card.kind)}`, TEXT_LEFT, BASELINE.line);
  if (card.best) {
    fillDarker(context, token('acc-t'), COLOR_KEPT.best);
    context.font = FONT.best;
    context.fillText(`New best at ${formatLength(card.kind)}`, TEXT_LEFT, BASELINE.best);
    context.fillText(withExtras(card.kind).trim(), TEXT_LEFT, BASELINE.extras);
  }
  fillDarker(context, roomColor(`${room} bg-room-skirting`), COLOR_KEPT.date);
  context.font = FONT.date;
  context.fillText(new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(card.finishedAt)), TEXT_LEFT, BASELINE.date);
}

export async function drawShareCard(card: ShareCard): Promise<Blob> {
  const sources = [art('cafe/monstera.svg'), art('cafe/bookshelf.svg'), art('cafe/rug.svg'), art('brand/logo-mark.svg')];
  if (card.catId) sources.push(poseArt(card.catId, card.best ? 'happy' : 'sit'));
  const fonts = Promise.all(Object.values(FONT).map(loadFontOrFallBack));
  const [, [monstera, bookshelf, rug, logo, cat]] = await inTime(Promise.all([fonts, Promise.all(sources.map(loadImage))]));
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser has no canvas to draw the card on');
  context.imageSmoothingEnabled = false;
  const room = card.catId ? 'room' : 'room room-gray';
  drawRoom(context, room, { monstera, bookshelf, rug }, cat);
  drawWords(context, card, room, logo);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card couldn't be made into a PNG"))), 'image/png');
  });
}
