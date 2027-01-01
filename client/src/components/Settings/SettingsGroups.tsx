import React from 'react';
import { Link } from 'react-router';

import { ResettableSection } from './ResettableSection';
import { SettingRow } from './SettingRow';
import { LengthDropdown } from '../common/LengthDropdown';
import { Segmented } from '../common/Segmented';
import { Swatches } from '../common/Swatches';

import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

import type { SettingsEditor } from '../../hooks/useSettingsEditor';

function choices<const T extends string>(...labels: [T, string][]): { value: T; label: string }[] {
  return labels.map(([value, label]) => ({ value, label }));
}

interface GroupProps {
  editor: SettingsEditor;
}

export const TestGroup: React.FC<GroupProps> = ({ editor }) => {
  const settings = usePlayer((state) => state.settings);

  return (
    <ResettableSection id="settings-test" title="Test" group="test" editor={editor}>
      <SettingRow title="Default test" help="What loads when you open Typurr." phoneHelp={null} status={editor.statusOf('defaultTest')}>
        <LengthDropdown label="Default test" value={settings.defaultTest} onPick={(value) => editor.set('defaultTest', value)} align="end" />
      </SettingRow>
      <SettingRow title="Quick restart" help="The key that throws away a test and starts fresh." status={editor.statusOf('quickRestart')}>
        <Segmented tone="plain" label="Quick restart" options={choices(['tab', 'Tab'], ['off', 'Off'])} value={settings.quickRestart} onChange={(value) => editor.set('quickRestart', value)} />
      </SettingRow>
      <SettingRow title="Caret" status={editor.statusOf('caret')}>
        <Segmented tone="plain" label="Caret" options={choices(['line', 'Line'], ['block', 'Block'], ['under', 'Under'])} value={settings.caret} onChange={(value) => editor.set('caret', value)} />
      </SettingRow>
      <SettingRow title="Time left" status={editor.statusOf('timeLeft')}>
        <Segmented tone="plain" label="Time left" options={choices(['number', 'Number'], ['bar', 'Bar'], ['off', 'Off'])} value={settings.timeLeft} onChange={(value) => editor.set('timeLeft', value)} />
      </SettingRow>
      <SettingRow title="Live speed" help="Off keeps the screen calm. Your results don't change." phoneHelp="Off keeps the screen calm." status={editor.statusOf('liveSpeed')}>
        <Segmented
          tone="plain"
          label="Live speed"
          options={choices(['on', 'On'], ['off', 'Off'])}
          value={settings.liveSpeed ? 'on' : 'off'}
          onChange={(value) => editor.set('liveSpeed', value === 'on')}
        />
      </SettingRow>
      <SettingRow title="Text size" status={editor.statusOf('textSize')}>
        <Segmented tone="plain" label="Text size" options={choices(['s', 'S'], ['m', 'M'], ['l', 'L'])} value={settings.textSize} onChange={(value) => editor.set('textSize', value)} />
      </SettingRow>
    </ResettableSection>
  );
};

export const LookGroup: React.FC<GroupProps> = ({ editor }) => {
  const worn = usePlayer((state) => state.worn);
  const reduceMotion = usePlayer((state) => state.reduceMotion);
  const sound = usePlayer((state) => state.sound);

  return (
    <ResettableSection id="settings-look" title="Look and sound" group="look" editor={editor}>
      <SettingRow title={worn ? `Wearing ${catName(worn)}` : 'No look yet'} help="Every look comes from a cat.">
        <span className="flex flex-none items-center gap-3">
          {worn && <Swatches cat={worn} />}
          <Link to="/cafe" className="lnk tap relative text-ui">
            Cafe
          </Link>
        </span>
      </SettingRow>
      <SettingRow title="Reduce motion" help="Kept on this device, not in your account." phoneHelp="Kept on this device." status={editor.statusOf('reduceMotion')}>
        <Segmented tone="plain" label="Reduce motion" options={choices(['device', 'Device'], ['on', 'On'], ['off', 'Off'])} value={reduceMotion} onChange={(value) => editor.setOnDevice('reduceMotion', value)} />
      </SettingRow>
      <SettingRow title="Sound" help="For gifts and boxes. Kept on this device." phoneHelp="For gifts and boxes." status={editor.statusOf('sound')}>
        <Segmented tone="plain" label="Sound" options={choices(['on', 'On'], ['off', 'Off'])} value={sound ? 'on' : 'off'} onChange={(value) => editor.setOnDevice('sound', value === 'on')} />
      </SettingRow>
    </ResettableSection>
  );
};
