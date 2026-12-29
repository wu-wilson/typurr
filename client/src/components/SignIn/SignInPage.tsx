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
  title: string;
  line: string;
}

export const SignInPage: React.FC<SignInPageProps> = ({ title, line }) => {
  const phone = useBreakpoint() === 'phone';
  const signIn = useSignInLines();
  const linesRef = useIntoView(signIn.line ? 'line' : Boolean(signIn.cancel));
  const readable = useAfterDelay(true, ANNOUNCE_DELAY_MS);
  const notices = <Notices spacing={`pt-4 ${readable ? '' : 'invisible'}`} signInStep={false} />;

  return (
    <PageLayout title={title} notices={false} className="pb-10">
      <h1 className="mt-7 hidden text-title md:block">{title}</h1>
      {!phone && notices}
      <CafeRoom />
      {phone && notices}
      <div className="mt-7 flex flex-col gap-5 md:grid md:grid-cols-[auto_auto_1fr] md:items-center md:gap-y-0">
        <p className="text-pretty text-body text-ink-2">{line}</p>
        <div className="flex flex-col items-start md:contents">
          <GoogleButton className="w-[220px] self-start" />
          <div ref={linesRef} className="flex flex-col items-start md:col-span-2 md:col-start-2 md:row-start-2">
            <LiveRegion>{signIn.line && <div className="mt-3">{signIn.line}</div>}</LiveRegion>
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
