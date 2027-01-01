const DOUBLE_TAP_MS = 500;

const SAME_SPOT_PX = 40;

const touch = window.matchMedia('(pointer: coarse)');

let firstTap: MouseEvent | null = null;
let secondOfTwo = false;

export function watchDoubleTaps(): void {
  const handleClick = (event: MouseEvent): void => {
    secondOfTwo =
      firstTap !== null &&
      event.timeStamp - firstTap.timeStamp < DOUBLE_TAP_MS &&
      Math.hypot(event.clientX - firstTap.clientX, event.clientY - firstTap.clientY) < SAME_SPOT_PX;
    if (!secondOfTwo) firstTap = event;
  };
  window.addEventListener('click', handleClick, true);
}

export function isSecondPress(event: Pick<MouseEvent, 'detail'>): boolean {
  const byKeyOrScreenReader = event.detail === 0;
  if (byKeyOrScreenReader) return false;
  return event.detail > 1 || (touch.matches && secondOfTwo);
}
