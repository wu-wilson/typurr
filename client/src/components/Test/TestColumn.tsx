import React, { useLayoutEffect, useRef, useState } from 'react';

import { CapsLockNote } from './CapsLockNote';
import { KeyHints } from './KeyHints';
import { LeftAlone } from './LeftAlone';
import { Paused } from './Paused';
import { keepFocus } from './press';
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

const QUIET = 'opacity-[0.24] hover:opacity-100';

interface TestColumnProps {
  test: TypingTest;
  phone: boolean;
  onboarding: React.ReactNode;
  signInStep: boolean;
  sheetOpen: boolean;
  onSheetOpen: (open: boolean) => void;
}

export const TestColumn: React.FC<TestColumnProps> = ({ test, phone, onboarding, signInStep, sheetOpen, onSheetOpen }) => {
  const messageRef = useRef<HTMLDivElement>(null);
  const messageHeight = useHeldHeight(messageRef, test.run.id);
  const shelfRef = useRef<HTMLDivElement>(null);
  const [shelfHeld, setShelfHeld] = useState<{ phone: boolean; height: number } | null>(null);
  const capsLock = useCapsLock();
  const { phase, run, restart } = test;
  const running = phase === 'running';
  const message = usePageMessage(signInStep, phase);

  useLayoutEffect(() => {
    const height = shelfRef.current?.getBoundingClientRect().height;
    setShelfHeld(running && height ? { phone, height } : null);
  }, [running]);

  let testShelf: React.ReactNode = null;
  if (phase === 'abandoned') testShelf = <LeftAlone onStartAgain={restart} />;
  else if (phase === 'paused') testShelf = <Paused run={run} onStartOver={restart} />;
  else if (capsLock && (running || !onboarding)) testShelf = <Shelf note={<CapsLockNote />} />;
  let shelf = testShelf ?? <Shelf />;
  if (onboarding) {
    shelf = (
      <div className="grid grid-cols-[minmax(0,1fr)]">
        <div
          aria-live={running ? 'off' : undefined}
          onMouseDown={running ? keepFocus : undefined}
          className={`fade col-start-1 row-start-1 ${running ? QUIET : ''} ${testShelf ? 'invisible' : ''}`}
        >
          {onboarding}
        </div>
        {testShelf && <div className="col-start-1 row-start-1 self-end">{testShelf}</div>}
      </div>
    );
  }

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
