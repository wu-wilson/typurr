import React from 'react';
import { Link } from 'react-router';

import { GoogleButton } from '../common/GoogleButton';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';
import { CafeRoom } from '../Room/CafeRoom';

import { useBreakpoint } from '../../hooks/useBreakpoint';

interface SignInPageProps {
  /** The page's name, which names the screen and heads the page. */
  title: string;
  /** The page's one line, saying what lives in the account. */
  line: string;
}

/**
 * What a guest sees in place of a page that needs an account.
 * @param props - The page's title and its one line
 * @returns The page: its title, the gray room with nobody in it as a band across the window, then the line, Google's
 *   button as the one step, and Privacy and terms
 */
export const SignInPage: React.FC<SignInPageProps> = ({ title, line }) => {
  const phone = useBreakpoint() === 'phone';
  // A line from the data layer, like a session that ended, sits under the title, or on a phone under the room, which
  // meets the top bar there, and leaves signing in to the button.
  const notices = <Notices spacing="pt-4" signInStep={false} />;

  return (
    <PageLayout title={title} notices={false} className="pb-10">
      <h1 className="mt-7 hidden text-title md:block">{title}</h1>
      {!phone && notices}
      <CafeRoom cats={[]} />
      {phone && notices}
      <div className="mt-7 flex flex-col gap-5 md:flex-row md:items-center">
        <p className="text-body text-ink-2">{line}</p>
        <GoogleButton />
        <Link to="/about" className="lnk tap relative self-start text-label md:ml-auto md:self-center">
          Privacy and terms
        </Link>
      </div>
    </PageLayout>
  );
};
