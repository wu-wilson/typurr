import React, { useRef } from 'react';
import { flushSync } from 'react-dom';

import { NoteTitle } from './OutcomeWords';
import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';
import { LoadingLine } from '../common/LoadingLine';
import { Message } from '../common/Message';
import { challengeLink } from '../common/places';
import { NameBox } from '../Results/NameBox';
import { ResultStrip } from '../Results/ResultStrip';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useNameEditor } from '../../hooks/useNameEditor';
import { useSecondPress } from '../../hooks/useSecondPress';
import { useShareLink } from '../../hooks/useShareLink';

const STACKED = 'col-start-1 row-start-1';

type Layer = 'loading' | 'line' | 'box';

interface SentStripProps {
  id: string;
  name: string | null;
  sending: boolean;
}

export const SentStrip: React.FC<SentStripProps> = ({ id, name, sending }) => {
  const phone = useBreakpoint() === 'phone';
  const changeRef = useRef<HTMLButtonElement>(null);
  const editor = useNameEditor();
  const { label, state, share } = useShareLink();
  const editing = editor.draft !== null;
  let showing: Layer = editing ? 'box' : 'line';
  if (sending) showing = 'loading';
  const isSecondPress = useSecondPress(showing);
  const problem = editor.problem ?? (state === 'failed' ? "The link didn't copy. It's in your address bar." : null);
  const layer = (which: Layer): string => `${STACKED} ${showing === which ? '' : 'invisible'}`;

  const handleChange = (event: React.MouseEvent): void => {
    if (!isSecondPress(event)) flushSync(editor.edit);
  };
  const handleMouseDown = (event: React.MouseEvent): void => {
    if (event.target === event.currentTarget) event.preventDefault();
  };
  const handleShare = (): void => {
    if (editing) editor.keep();
    else editor.drop();
    share(challengeLink(id));
  };

  return (
    <ResultStrip>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-center md:flex-1">
        {sending && <LoadingLine className={STACKED}>Sending your score</LoadingLine>}
        <p className={`text-pretty ${layer('line')}`}>
          <b className="font-medium text-ink">
            <NoteTitle note="sent" name={name} />
          </b>{' '}
          {problem && !editing ? <b className="font-medium text-err">{problem}</b> : "They'll see it next time they visit."}{' '}
          <button ref={changeRef} type="button" onClick={handleChange} className="lnk tap relative">
            Change name
          </button>
        </p>
        <div onMouseDown={handleMouseDown} className={`flex flex-col gap-2 md:flex-row md:items-center md:gap-3 ${layer('box')}`}>
          <NameBox editor={editor} openerRef={changeRef} className="w-full flex-none md:-my-0.5 md:-ml-2 md:w-[300px]" />
          {editing && problem && <Message title={problem} />}
        </div>
      </div>
      <Button variant="secondary" full={phone} onClick={handleShare} className={`flex-none max-md:min-h-11 md:-my-px md:ml-auto ${sending ? 'invisible' : ''}`}>
        {label}
      </Button>
      <LiveRegion className="sr-only">{problem ?? (state === 'copied' && 'Link copied.')}</LiveRegion>
    </ResultStrip>
  );
};
