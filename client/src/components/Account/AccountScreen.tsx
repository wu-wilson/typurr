import React from 'react';
import { Link, useNavigate } from 'react-router';

import { AccountCounts } from './AccountCounts';
import { AccountGone } from './AccountGone';
import { DeleteAccount } from './DeleteAccount';
import { DownloadRow } from './DownloadRow';
import { ProfileHeader } from './ProfileHeader';
import { ProfilePicker } from './ProfilePicker';
import { Button } from '../common/Button';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';
import { SettingRow } from '../Settings/SettingRow';
import { SettingsSection } from '../Settings/SettingsSection';
import { SignInPage } from '../SignIn/SignInPage';

import { useDeleteAccount } from '../../hooks/useDeleteAccount';
import { usePlayer } from '../../store/player';

import type { DeletePhase } from '../../hooks/useDeleteAccount';

interface AccountPageProps {
  phase: DeletePhase;
  onDelete: () => void;
  onReset: () => void;
}

/**
 * The signed in page: who you are, then the profile picture, your data, signing out and deleting.
 * @param props - The delete's phase, the delete and the way back from it
 * @returns The page
 */
const AccountPage: React.FC<AccountPageProps> = ({ phase, onDelete, onReset }) => {
  const signOut = usePlayer((state) => state.signOut);
  const navigate = useNavigate();

  // Signing out works at once and loses nothing, so it lands back on the test, where one line says where the cats went.
  const handleSignOut = (): void => {
    void signOut();
    navigate('/', { replace: true });
  };

  return (
    // The page's lines sit under its title, as the Cafe's do.
    <PageLayout title="Account" notices={false} className="pb-16 md:pt-8">
      <h1 className="hidden text-title md:block">Account</h1>
      <Notices spacing="pt-4" />
      <div className="max-md:pt-5 md:mt-6 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-12">
        <ProfileHeader />
        <div className="min-w-0 max-md:mt-6">
          <SettingsSection id="account-picture" title="Profile picture">
            <ProfilePicker />
          </SettingsSection>
          <SettingsSection id="account-data" title="Your data">
            <AccountCounts />
            <DownloadRow />
            <SettingRow title="Sign out">
              <Button size="sm" variant="secondary" onClick={handleSignOut}>
                Sign out
              </Button>
            </SettingRow>
          </SettingsSection>
          <SettingsSection id="account-leaving" title="Leaving">
            <DeleteAccount phase={phase} onDelete={onDelete} onReset={onReset} />
          </SettingsSection>
          <Link to="/about" className="lnk tap relative text-small">
            Privacy and terms
          </Link>
        </div>
      </div>
    </PageLayout>
  );
};

/**
 * The account, signed in only: who you are, your picture, your data and how to leave, with Privacy and terms at the foot.
 * @returns The account page, or for a guest the sign in page, or the account deleted page after a delete here
 */
export const AccountScreen: React.FC = () => {
  const auth = usePlayer((state) => state.auth);
  const sub = usePlayer((state) => state.sub);
  const { phase, start, reset } = useDeleteAccount();

  if (phase === 'gone') return <AccountGone />;
  // A guest sees it even while a delete waits for its answer, as when another tab signs out meanwhile.
  if (auth !== 'signedIn') return <SignInPage title="Account" line="Sign in to see your account." />;
  // Another account, signed in from another tab, gets the page fresh, so no picker, confirm, typed word or line from
  // the last one carries over.
  return <AccountPage key={sub} phase={phase} onDelete={start} onReset={reset} />;
};
