import { formatLength } from '../../lib/format';

import { LENGTHS } from '../../constants/typing';

import type { Mode } from '../../types/test';

export function lengthOptions(mode: Mode): { value: string; label: string; name: string }[] {
  return LENGTHS[mode].map((length) => ({ value: String(length), label: String(length), name: formatLength({ mode, length }) }));
}
