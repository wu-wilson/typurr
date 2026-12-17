import React from 'react';
import { Link } from 'react-router';

import { SettingRow } from './SettingRow';
import { SettingsSection } from './SettingsSection';
import { DownloadRow } from '../Account/DownloadRow';

/**
 * Data: Download my data, the account as one file to keep, and a link to the Account page, where deleting lives.
 * @returns The Data section
 */
export const DataGroup: React.FC = () => (
  <SettingsSection id="settings-data" title="Data">
    <DownloadRow />
    <SettingRow title="Delete my account" help="Deleting happens on the Account page.">
      <Link to="/account" className="lnk tap relative text-ui">
        Account
      </Link>
    </SettingRow>
  </SettingsSection>
);
