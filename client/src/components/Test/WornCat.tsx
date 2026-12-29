import React, { memo } from 'react';

import { NARROW_EDGE_QUERY } from './Shelf';
import { CatPerch } from '../common/CatPerch';
import { CatSprite } from '../common/CatSprite';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useReducedMotion } from '../../hooks/useMotion';
import { usePerchScale } from '../../hooks/usePerchScale';
import { useStirs } from '../../hooks/useStirs';
import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

import type { CatMove } from '../common/catMoves';

const NAP_REACH = 16;
const STIRS: CatMove[] = ['tailFlick', 'tailFlick', 'tailFlick', 'slowBlink', 'stretch', 'strollLeft'];
const STIRS_IN_PLACE = STIRS.filter((move) => move !== 'strollLeft');
const STIR_EVERY = { least: 6_000, most: 12_000 };

interface WornCatProps {
  asleep: boolean;
  canStroll: boolean;
}

const WornCatView: React.FC<WornCatProps> = ({ asleep, canStroll }) => {
  const worn = usePlayer((state) => state.worn);
  const scale = usePerchScale();
  const phone = useBreakpoint() === 'phone';
  const narrow = useMediaQuery(NARROW_EDGE_QUERY);
  const reduced = useReducedMotion();
  const { stir, settle } = useStirs(worn && !asleep ? [{ id: worn, moves: canStroll ? STIRS : STIRS_IN_PLACE }] : [], reduced, STIR_EVERY);
  if (!worn) return null;
  const name = catName(worn);
  let inset = 32;
  if (phone) inset = narrow ? 8 : 16;

  return (
    <CatPerch inset={asleep ? inset : inset + NAP_REACH * scale}>
      {asleep ? (
        <CatSprite key="nap" id={worn} pose="nap" move="doze" scale={scale} label={`${name}, asleep on the card`} />
      ) : (
        <CatSprite warm id={worn} move={stir?.move} onMoved={settle} scale={scale} label={`${name}, sitting on the card`} />
      )}
    </CatPerch>
  );
};

export const WornCat = memo(WornCatView);
