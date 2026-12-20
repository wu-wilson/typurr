import React, { memo } from 'react';

import { noticeCopy } from './copy';
import { GiftLine } from './GiftLine';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';

import { useShownNotices } from '../../hooks/useShownNotices';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

interface NoticesProps {
  /** The space around the lines while any show, as where they sit needs. Top of the page by default. */
  spacing?: string;
  /** Whether a line may offer Sign in. A page that already shows Continue with Google turns it off. */
  signInStep?: boolean;
  /** Whether the gifts' line may show, which a test under way turns off. It waits out any other line too. */
  gifts?: boolean;
}

/**
 * The lines, memoized so a keystroke in the test column around them doesn't redraw them.
 * @param props - The space around the lines, whether Sign in may be a step, and whether the gifts' line may show
 * @returns The lines, in a live region
 */
const NoticesView: React.FC<NoticesProps> = ({ spacing = 'pb-2 pt-4 md:pt-6', signInStep = true, gifts = true }) => {
  const openSignIn = useUi((state) => state.openSignIn);
  const changesInPlace = useUi((state) => state.changesInPlace);
  const cats = usePlayer((state) => state.cats.length);
  const kibble = usePlayer((state) => state.kibble);
  const notices = useShownNotices().filter((notice) => notice.kind !== 'changeFailed' || changesInPlace === 0);
  // Gifts wait for the first cat, since before it there's no kibble in the header for them to land in.
  const giftsWaiting = usePlayer((state) => state.auth === 'signedIn' && state.cats.length > 0 && state.gifts.length > 0);
  // Lines take turns, so they never stack: the gifts' line waits until the others have gone.
  const giftLine = gifts && giftsWaiting && notices.length === 0;

  return (
    <LiveRegion className={`flex w-full flex-col gap-3 ${notices.length > 0 || giftLine ? spacing : ''}`}>
      {notices.map((notice) => {
        const copy = noticeCopy(notice, signInStep, { cats, kibble });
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
      {giftLine && <GiftLine />}
    </LiveRegion>
  );
};

/**
 * The lines the data layer raises, then gifts waiting once they've gone, leaving a failed change to its control.
 * @param props - The space around the lines, whether Sign in may be a step, and whether the gifts' line may show
 * @returns The lines, in a polite live region that stays mounted
 */
export const Notices = memo(NoticesView);
