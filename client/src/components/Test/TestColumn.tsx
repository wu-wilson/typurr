import React, { useLayoutEffect, useRef, useState } from 'react';

import { CapsLockNote } from './CapsLockNote';
import { KeyHints } from './KeyHints';
import { LeftAlone } from './LeftAlone';
import { Paused } from './Paused';
import { Shelf } from './Shelf';
import { TestHeader } from './TestHeader';
import { TypingArea } from './TypingArea';
import { WornCat } from './WornCat';
import { Card } from '../common/Card';
import { LiveRegion } from '../common/LiveRegion';
import { NoticeCard } from '../Notices/NoticeCard';

import { useCapsLock } from '../../hooks/useCapsLock';
import { useHeldHeight } from '../../hooks/useHeldHeight';
import { usePageMessage } from '../../hooks/usePageMessage';

import type { TypingTest } from '../../hooks/useTypingTest';

/** How the onboarding's shelf goes quiet while a test runs, and comes back under the pointer. */
const QUIET = 'opacity-[0.24] hover:opacity-100';

interface TestColumnProps {
  test: TypingTest;
  phone: boolean;
  /** The onboarding's shelf, the welcome or the boxes left, or null once it's over or set aside, and while a phone's keyboard is up. */
  onboarding: React.ReactNode;
  /** Whether the page's message may offer Sign in, which it doesn't while the welcome shows Continue with Google. */
  signInStep: boolean;
  /** Whether a phone's test sheet is open. */
  sheetOpen: boolean;
  onSheetOpen: (open: boolean) => void;
}

/**
 * The test in the column: the page's message, the shelf, the words card with the worn cat on it, and the hints.
 * @param props - The test, whether it's a phone, the onboarding's shelf, whether a message may offer Sign in, and the sheet
 * @returns The column
 */
export const TestColumn: React.FC<TestColumnProps> = ({ test, phone, onboarding, signInStep, sheetOpen, onSheetOpen }) => {
  const messageRef = useRef<HTMLDivElement>(null);
  const messageHeight = useHeldHeight(messageRef, test.run.id);
  const shelfRef = useRef<HTMLDivElement>(null);
  const [shelfHeld, setShelfHeld] = useState<{ phone: boolean; height: number } | null>(null);
  const capsLock = useCapsLock();
  const { phase, run, restart } = test;
  const running = phase === 'running';
  const message = usePageMessage(signInStep, phase);

  // The shelf keeps the height it had as the test started or resumed until it stops, since the onboarding can come or go
  // meanwhile, as when the session ends or Start typing sets the boxes left aside. The hold is for the layout it was
  // measured in alone, since at a switch this can run before the onboarding has redrawn for the other.
  useLayoutEffect(() => {
    const height = shelfRef.current?.getBoundingClientRect().height;
    setShelfHeld(running && height ? { phone, height } : null);
  }, [running]);

  // The shelf says what the test has to: a test left alone or paused, else the caps lock note, mid test or with no
  // onboarding, since before a test the welcome and the boxes left show their own. The onboarding keeps its place under
  // them unseen, so the shelf never shrinks under the words.
  let said: React.ReactNode = null;
  if (phase === 'abandoned') said = <LeftAlone onStartAgain={restart} />;
  else if (phase === 'paused') said = <Paused run={run} onStartOver={restart} />;
  else if (capsLock && (running || !onboarding)) said = <Shelf note={<CapsLockNote />} />;
  let shelf = said ?? <Shelf />;
  if (onboarding) {
    // While a test runs the onboarding goes quiet, for a screen reader too, which would read all of it over the typing as
    // it comes back from under a line. A press on it keeps focus on the words, so its buttons work without pausing the
    // test.
    shelf = (
      <div className="grid grid-cols-[minmax(0,1fr)]">
        <div
          aria-live={running ? 'off' : undefined}
          onMouseDown={running ? (event) => event.preventDefault() : undefined}
          className={`fade col-start-1 row-start-1 ${running ? QUIET : ''} ${said ? 'invisible' : ''}`}
        >
          {onboarding}
        </div>
        {said && <div className="col-start-1 row-start-1 self-end">{said}</div>}
      </div>
    );
  }

  // Nothing that fades or goes ever moves the words: the message keeps its height until the next test, and the shelf its
  // own while a test runs, with what it holds standing on the card. From desktop up the message stands 24px off the shelf,
  // clear of the worn cat's 3x frame, which a slow blink's heart reaches into. The even padding holds the column off the
  // header in a short window without moving it off center.
  return (
    <section aria-label="Typing test" className="w-full py-4">
      <div style={{ minHeight: messageHeight }}>
        <div ref={messageRef}>
          <NoticeCard message={message} test={run.id} className="flex justify-center pb-3 md:pb-6" />
        </div>
      </div>
      <div className="flex flex-col justify-end" style={{ height: running && shelfHeld?.phone === phone ? shelfHeld.height : undefined }}>
        <LiveRegion ref={shelfRef}>{shelf}</LiveRegion>
      </div>
      <Card>
        <WornCat asleep={phase !== 'ready'} byBoxes={onboarding !== null} />
        <TestHeader run={run} phase={phase} phone={phone} restart={restart} sheetOpen={sheetOpen} onSheetOpen={onSheetOpen} />
        <TypingArea test={test} faded={phase === 'paused' || phase === 'abandoned'} />
      </Card>
      <KeyHints faded={running} />
    </section>
  );
};
