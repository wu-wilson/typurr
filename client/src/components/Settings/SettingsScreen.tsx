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

const isRendered = (element: Element): boolean => element.getClientRects().length > 0;

const SettingsPage: React.FC = () => {
  const editor = useSettingsEditor();
  const phone = useBreakpoint() === 'phone';
  const focusedLink = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const link = focusedLink.current;
    if (!link || isRendered(link) || !(isFocusLost() || document.activeElement === link)) return;
    focusedLink.current = null;
    document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  }, [phone]);

  const handleFocus = (event: React.FocusEvent): void => {
    focusedLink.current = event.target instanceof HTMLAnchorElement && event.target.hash ? event.target : null;
  };
  const handleBlur = (event: React.FocusEvent): void => {
    if (isRendered(event.target)) focusedLink.current = null;
  };

  return (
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

export const SettingsScreen: React.FC = () => {
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const sub = usePlayer((state) => state.sub);
  return signedIn ? <SettingsPage key={sub} /> : <SignInPage title="Settings" line="Settings live in your account. Sign in to change them." />;
};
