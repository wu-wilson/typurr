import React from 'react';
import { Link } from 'react-router';

import { SettingRow } from './SettingRow';
import { DownloadRow } from '../Account/DownloadRow';
import { Section } from '../common/Section';

export const DataGroup: React.FC = () => (
  <Section id="settings-data" title="Data">
    <DownloadRow />
    <SettingRow title="Delete my account" help="Deleting happens on the Account page.">
      <Link to="/account" className="lnk tap relative text-ui">
        Account
      </Link>
    </SettingRow>
  </Section>
);
