import React, { useRef } from 'react';
import { useNavigate } from 'react-router';

import { CafeControls } from './CafeControls';
import { CafeGrid } from './CafeGrid';
import { CafeHeader } from './CafeHeader';
import { gridBesidePage } from './grid';
import { SelectBar } from './SelectBar';
import { CatPanel } from '../CatDetail/CatPanel';
import { NotMet } from '../CatDetail/NotMet';
import { Button } from '../common/Button';
import { ChangeLine } from '../Notices/ChangeLine';
import { Notices } from '../Notices/Notices';
import { CafeRoom } from '../Room/CafeRoom';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { dismissNotMet, useCafeNav } from '../../hooks/useCafeNav';
import { useCafeView } from '../../hooks/useCafeView';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useOutToggle } from '../../hooks/useOutToggle';
import { usePlayer } from '../../store/player';

import { SEATS } from '../../constants/economy';

import type { UseCafeGridResult } from '../../hooks/useCafeGrid';
import type { UseNotMetResult } from '../../hooks/useCafeNav';

/**
 * A phone's count of who's out under the room, with Choose who's out beside it, where focus comes back after choosing.
 * @param props - How many are out, and what Choose who's out does
 * @returns The row
 */
const OutRow: React.FC<{ out: number; onChoose: () => void }> = ({ out, onChoose }) => (
  <div className="mt-2.5 flex min-h-11 items-center gap-3 text-[15px]">
    <b className="font-medium">{out ? `${out} of ${SEATS} out` : 'Nobody out'}</b>
    <button type="button" data-choose-out className="lnk tap relative ml-auto" onClick={onChoose}>
      Choose who's out
    </button>
  </div>
);

interface GridRowProps {
  /** A cat's page or `NotMet` beside the grid from desktop up, or null. */
  panel: React.ReactNode;
  children: React.ReactNode;
}

/**
 * The row under the room, the grid and any page beside it, measured on its own so a resize redraws only the row.
 * @param props - The page beside the grid, and the grid's column
 * @returns The row, its tiles as wide beside a page as without one
 */
const GridRow: React.FC<GridRowProps> = ({ panel, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref);

  return (
    <div
      ref={ref}
      className={`mt-[5px] md:mt-[18px] ${panel ? 'md:grid md:items-start md:gap-6' : ''}`}
      // Beside a page, the grid keeps the tiles it has without one, and the page takes the rest of the row.
      style={panel && width ? { gridTemplateColumns: `${gridBesidePage(width)}px minmax(0, 1fr)` } : undefined}
    >
      {children}
      {panel}
    </div>
  );
};

interface CafeMainProps {
  grid: UseCafeGridResult;
  /** The cat whose page is open beside the grid, from desktop up. */
  open: string | null;
  /** `NotMet`, opened in place from a silhouette. */
  notMet: UseNotMetResult;
}

/**
 * The cafe with cats in it: the title row, the room band with the cats out, then the tabs and search over the grid.
 * @param props - The grid, the open cat, and `NotMet`
 * @returns The cafe
 */
export const CafeMain: React.FC<CafeMainProps> = ({ grid, open, notMet }) => {
  const phone = useBreakpoint() === 'phone';
  const met = usePlayer((state) => state.cats.length);
  const draft = useCafeView((state) => state.draft);
  const { out, seat, failed } = useOutToggle();
  const { open: openCat } = useCafeNav();
  const navigate = useNavigate();
  const seated = draft ?? out;
  // Choosing takes the whole grid, so a page open beside it closes, as choosing from a cat's page does.
  const handleChoose = (): void => {
    useCafeView.getState().choose(out);
    dismissNotMet();
    if (open) navigate('/cafe');
  };
  let panel: React.ReactNode = null;
  if (!phone && notMet.open !== null) panel = <NotMet id={notMet.open} phone={false} choosing={draft !== null} onClose={notMet.close} />;
  else if (!phone && open) panel = <CatPanel id={open} order={grid.order} />;

  return (
    <>
      <CafeHeader met={met} out={seated.length}>
        {!draft && (
          <Button variant="secondary" size="sm" data-choose-out onClick={handleChoose}>
            Choose who's out
          </Button>
        )}
      </CafeHeader>
      {!phone && <Notices spacing="pt-4" />}
      <CafeRoom cats={seated} />
      {phone && <Notices spacing="pt-4" />}
      {phone && !draft && <OutRow out={out.length} onChoose={handleChoose} />}
      <GridRow panel={panel}>
        {/* The page's end spacing sits inside the row, so a cat's page beside the grid stays pinned through the end. */}
        <div className="min-w-0 pb-10">
          {draft ? <SelectBar draft={draft} out={out} onSeat={seat} /> : <CafeControls counts={grid.counts} />}
          <ChangeLine failed={failed !== null && !draft} className="mt-3" />
          <div className="mt-2 md:mt-3.5">
            <CafeGrid
              tiles={grid.tiles}
              mode={draft ? 'select' : 'link'}
              out={seated}
              // While choosing, only the cat waiting for a seat is ringed, even with `NotMet` beside the grid.
              selected={draft ? null : (notMet.open ?? open)}
              onOpen={(id) => openCat(id)}
              onToggle={(id) => useCafeView.getState().toggle(id)}
              onOpenUnmet={notMet.show}
            />
          </div>
        </div>
      </GridRow>
    </>
  );
};
