import React, { useRef } from 'react';

import { CapsLockNote } from './CapsLockNote';
import { KeyHints } from './KeyHints';
import { LeftAlone } from './LeftAlone';
import { Paused } from './Paused';
import { Shelf, ShelfPerched } from './Shelf';
import { TestHeader } from './TestHeader';
import { TypingArea } from './TypingArea';
import { WornCat } from './WornCat';
import { Card } from '../common/Card';
import { LiveRegion } from '../common/LiveRegion';
import { Notices } from '../Notices/Notices';

import { useCapsLock } from '../../hooks/useCapsLock';
import { useHeldHeight } from '../../hooks/useHeldHeight';
import { usePlayer } from '../../store/player';

import type { TypingTest } from '../../hooks/useTypingTest';

/** How the onboarding's shelf goes quiet while a test runs, and comes back under the pointer. */
const QUIET = 'opacity-[0.24] hover:opacity-100';

interface TestColumnProps {
  test: TypingTest;
  phone: boolean;
  /** The onboarding's shelf, the welcome or the boxes left, or null once it's over or set aside, and while a phone's keyboard is up. */
  onboarding: React.ReactNode;
  /** Whether the page's lines may offer Sign in, which they don't while the welcome shows Continue with Google. */
  signInStep: boolean;
  /** Whether a phone's test sheet is open. */
  sheetOpen: boolean;
  onSheetOpen: (open: boolean) => void;
}

/**
 * The test in the column: the page's lines, the shelf, the words card with the worn cat on it, and the hints.
 * @param props - The test, whether it's a phone, the onboarding's shelf, whether a line may offer Sign in, and the sheet
 * @returns The column
 */
export const TestColumn: React.FC<TestColumnProps> = ({ test, phone, onboarding, signInStep, sheetOpen, onSheetOpen }) => {
  const linesRef = useRef<HTMLDivElement>(null);
  const linesHeight = useHeldHeight(linesRef, test.run.id);
  const capsLock = useCapsLock();
  const perched = usePlayer((state) => state.worn !== null);
  const { phase, run, restart } = test;
  const running = phase === 'running';

  // The shelf says what the test has to: a test left alone or paused, else the caps lock note, mid test or with no
  // onboarding, since before a test the welcome and the boxes left show their own. The onboarding keeps its place under
  // them unseen, so the shelf never shrinks under the words.
  let said: React.ReactNode = null;
  if (phase === 'abandoned') said = <LeftAlone onStartAgain={restart} />;
  else if (phase === 'paused') said = <Paused run={run} onStartOver={restart} />;
  else if (capsLock && (running || !onboarding)) said = <Shelf note={<CapsLockNote />} />;
  let shelf = said ?? <Shelf />;
  if (onboarding) {
    // While a test runs the onboarding goes quiet, and a press on it keeps focus on the words, so its buttons work
    // without pausing the test.
    shelf = (
      <div className="grid">
        <div
          onMouseDown={running ? (event) => event.preventDefault() : undefined}
          className={`fade col-start-1 row-start-1 ${running ? QUIET : ''} ${said ? 'invisible' : ''}`}
        >
          {onboarding}
        </div>
        {said && <div className="col-start-1 row-start-1 self-end">{said}</div>}
      </div>
    );
  }

  // Nothing that fades or goes ever moves the words: the lines keep their height until the next test, the gifts' line
  // included, which waits out a test under way, and the shelf keeps its own. From desktop up the lines stand 24px off
  // the shelf, clear of the worn cat's 3x frame, which a slow blink's heart reaches into. The even padding holds the
  // column off the header in a short window without moving it off center.
  return (
    <section aria-label="Typing test" className="flex w-full flex-col py-4">
      <div style={{ minHeight: linesHeight }}>
        <div ref={linesRef} className="flow-root">
          <Notices spacing="pb-3 md:pb-6" signInStep={signInStep} gifts={!running && phase !== 'paused'} />
        </div>
      </div>
      <ShelfPerched value={perched}>
        <LiveRegion>{shelf}</LiveRegion>
      </ShelfPerched>
      <Card>
        <WornCat asleep={phase !== 'ready'} byBoxes={onboarding !== null} />
        <TestHeader run={run} phase={phase} phone={phone} restart={restart} sheetOpen={sheetOpen} onSheetOpen={onSheetOpen} />
        <TypingArea test={test} faded={phase === 'paused' || phase === 'abandoned'} />
      </Card>
      <KeyHints faded={running} />
    </section>
  );
};
