import React from 'react';
import { Link } from 'react-router';

import { GoogleButton, useSignInLines } from '../common/GoogleButton';
import { LiveRegion } from '../common/LiveRegion';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';
import { CafeRoom } from '../Room/CafeRoom';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useIntoView } from '../../hooks/useIntoView';

import { ANNOUNCE_DELAY_MS } from '../../constants/config';

interface SignInPageProps {
  /** The page's name, which names the screen and heads the page. */
  title: string;
  /** The page's one line, saying what lives in the account. */
  line: string;
}

/**
 * What a guest sees in place of a page that needs an account.
 * @param props - The page's title and its one line
 * @returns The page: its title, the gray room with nobody in it as a band across the window, then the line, Continue
 *   with Google as the one step, and Privacy and terms
 */
export const SignInPage: React.FC<SignInPageProps> = ({ title, line }) => {
  const phone = useBreakpoint() === 'phone';
  const signIn = useSignInLines();
  // Under the button, they can land past the end of a window as short as a phone held sideways.
  const linesRef = useIntoView(signIn.line ? 'line' : Boolean(signIn.cancel));
  // A line from the data layer, like a session that ended, sits under the title, or on a phone under the room, which
  // meets the top bar there, and leaves signing in to the button. It comes with the page that takes a signed in one's
  // place, so it holds its room unseen for a beat, or a screen reader wouldn't read it.
  const readable = useAfterDelay(true, ANNOUNCE_DELAY_MS);
  const notices = <Notices spacing={`pt-4 ${readable ? '' : 'invisible'}`} signInStep={false} />;

  return (
    <PageLayout title={title} notices={false} className="pb-10">
      <h1 className="mt-7 hidden text-title md:block">{title}</h1>
      {!phone && notices}
      <CafeRoom />
      {phone && notices}
      {/* Sign in's own line and Cancel go under the button, from desktop up in a row of their own, so the page's line
          and Privacy and terms stay centered on the button as they come and go. */}
      <div className="mt-7 flex flex-col gap-5 md:grid md:grid-cols-[auto_auto_1fr] md:items-center md:gap-y-0">
        <p className="text-pretty text-body text-ink-2">{line}</p>
        <div className="flex flex-col items-start md:contents">
          <GoogleButton bare />
          <div ref={linesRef} className="flex flex-col items-start md:col-span-2 md:col-start-2 md:row-start-2">
            <LiveRegion>{signIn.line && <div className="mt-3">{signIn.line}</div>}</LiveRegion>
            {/* On a phone it keeps room below, so its 44px target stays clear of Privacy and terms. */}
            {signIn.cancel && <div className="mt-3 max-md:pb-1.5">{signIn.cancel}</div>}
          </div>
        </div>
        <Link
          to="/about"
          className="lnk tap relative self-start whitespace-nowrap text-label md:col-start-3 md:row-start-1 md:self-center md:justify-self-end"
        >
          Privacy and terms
        </Link>
      </div>
    </PageLayout>
  );
};
