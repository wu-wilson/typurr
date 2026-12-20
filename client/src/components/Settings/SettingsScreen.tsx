import React, { useEffect, useRef } from 'react';

import { DataGroup } from './DataGroup';
import { SettingsEditorContext } from './editorContext';
import { LookGroup, TestGroup } from './SettingsGroups';
import { SettingsNav } from './SettingsNav';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';
import { SignInPage } from '../SignIn/SignInPage';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useSettingsEditor } from '../../hooks/useSettingsEditor';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';

/**
 * Says whether an element shows, which one a layout switch hid doesn't.
 * @param element - The element
 * @returns True when it has a box on the page
 */
const shows = (element: Element): boolean => element.getClientRects().length > 0;

/**
 * The signed in page: the title, the side list of sections, and the three sections.
 * @returns The page
 */
const SettingsPage: React.FC = () => {
  const editor = useSettingsEditor();
  const phone = useBreakpoint() === 'phone';
  // The side link that has focus, kept as a switch to a phone hides it, so focus can go on to its section.
  const focusedLink = useRef<HTMLAnchorElement | null>(null);

  // A switch to a phone hides the side list. Focus on one of its links, whether it has fallen to the page yet or not,
  // goes to the section the link leads to.
  useEffect(() => {
    const link = focusedLink.current;
    if (!link || shows(link) || !(isFocusLost() || document.activeElement === link)) return;
    focusedLink.current = null;
    document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  }, [phone]);

  const handleFocus = (event: React.FocusEvent): void => {
    focusedLink.current = event.target instanceof HTMLAnchorElement && event.target.hash ? event.target : null;
  };
  // Focus that moves on lets go of the link, but a switch that hides it blurs it hidden, so it's kept.
  const handleBlur = (event: React.FocusEvent): void => {
    if (shows(event.target)) focusedLink.current = null;
  };

  return (
    // The page's lines sit under its title, as the Cafe's do.
    <PageLayout title="Settings" notices={false} className="pb-16 md:pt-8">
      <SettingsEditorContext value={editor}>
        <h1 className="hidden text-title md:block">Settings</h1>
        <Notices spacing="pt-4" />
        <div onFocus={handleFocus} onBlur={handleBlur} className="md:mt-6 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-12">
          <div className="hidden md:block">
            <SettingsNav />
          </div>
          <div className="min-w-0 max-md:pt-5">
            <TestGroup editor={editor} />
            <LookGroup editor={editor} />
            <DataGroup />
          </div>
        </div>
      </SettingsEditorContext>
    </PageLayout>
  );
};

/**
 * Settings, where every control saves itself with a quiet Saved under its name, so there's no Save button to forget.
 * @returns The settings page, or for a guest the sign in page, since settings live in the account
 */
export const SettingsScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  // Another account, signed in from another tab, gets the page fresh, so no picker, Saved or line from the last one
  // carries over.
  return signedIn ? <SettingsPage key={sub} /> : <SignInPage title="Settings" line="Settings live in your account. Sign in to change them." />;
};
