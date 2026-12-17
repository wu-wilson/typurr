import React, { memo } from 'react';

import { noticeCopy } from './copy';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

import { useShownNotices } from '../../hooks/useShownNotices';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { isSignInAvailable } from '../../lib/google';

interface NoticesProps {
  /** The space around the lines while any show, as where they sit needs. Top of the page by default. */
  spacing?: string;
  /** Whether a line may offer Sign in. A page that already shows Google's button turns it off. */
  signInStep?: boolean;
}

/**
 * The lines, memoized so a keystroke in the test column above them doesn't redraw them.
 * @param props - The space around the lines, and whether Sign in may be a step
 * @returns The lines, in a live region
 */
const NoticesView: React.FC<NoticesProps> = ({ spacing = 'pb-2 pt-4 md:pt-6', signInStep = true }) => {
  const openSignIn = useUi((state) => state.openSignIn);
  const changesInPlace = useUi((state) => state.changesInPlace);
  const cats = usePlayer((state) => state.cats.length);
  const kibble = usePlayer((state) => state.kibble);
  const notices = useShownNotices().filter((notice) => notice.kind !== 'changeFailed' || changesInPlace === 0);
  const step = signInStep && isSignInAvailable();

  return (
    <LiveRegion className={`flex w-full flex-col gap-3 ${notices.length > 0 ? spacing : ''}`}>
      {notices.map((notice) => {
        const copy = noticeCopy(notice, step, { cats, kibble });
        return (
          <Message
            key={notice.id}
            title={copy.title}
            tone={copy.tone}
            variant="note"
            action={
              copy.action && (
                <button type="button" data-sign-in onClick={openSignIn} className="lnk tap relative text-ui">
                  Sign in
                </button>
              )
            }
          >
            {copy.body}
          </Message>
        );
      })}
    </LiveRegion>
  );
};

/**
 * The in-place lines the data layer raises, leaving a change that didn't save to a control that says so itself.
 * @param props - The space around the lines, and whether Sign in may be a step
 * @returns The lines, in a polite live region that stays mounted
 */
export const Notices = memo(NoticesView);
