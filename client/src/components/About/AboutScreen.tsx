import React from 'react';

import { AboutSections } from './AboutSections';
import { PageLayout } from '../common/PageLayout';

/**
 * About Typurr, linked as Privacy and terms from the sign in pages, a guest's menu and Account.
 * @returns The About page
 */
export const AboutScreen: React.FC = () => (
  <PageLayout title="About Typurr" className="pb-16 md:pt-8">
    <h1 className="hidden text-title md:block">About Typurr</h1>
    <p className="text-body text-ink-2 max-md:pt-5 md:mt-1">Privacy and terms</p>
    <AboutSections />
  </PageLayout>
);
