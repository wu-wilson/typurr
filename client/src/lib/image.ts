import { API_TIMEOUT_MS } from '../constants/config';

const LOADED = new Set<string>();

export function hasLoaded(src: string): boolean {
  return LOADED.has(src);
}

export async function loadImage(src: string, { attempt = 0, asMask = false, signal = AbortSignal.timeout(API_TIMEOUT_MS) } = {}): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const image = new Image();
    const fail = (): void => reject(new Error(`Couldn't load ${src}`));
    if (asMask) image.crossOrigin = 'anonymous';
    image.onload = () => resolve();
    image.onerror = fail;
    signal.addEventListener('abort', fail);
    image.src = attempt > 0 ? `${src}&try=${attempt}` : src;
  });
  LOADED.add(src);
}
