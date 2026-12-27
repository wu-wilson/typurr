import React from 'react';

import { AboutSections } from './AboutSections';
import { PageLayout } from '../common/PageLayout';
import { Notices } from '../Notices/Notices';

export const AboutScreen: React.FC = () => (
  <PageLayout title="About Typurr" notices={false} className="pb-16 md:pt-8">
    <h1 className="hidden text-title md:block">About Typurr</h1>
    <p className="text-body text-ink-2 max-md:pt-5 md:mt-1">Privacy and terms</p>
    <Notices spacing="pt-4" />
    <AboutSections />
  </PageLayout>
);
