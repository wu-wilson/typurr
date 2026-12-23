import React from 'react';
import { Link } from 'react-router';

import { SettingRow } from './SettingRow';
import { SettingsSection } from './SettingsSection';
import { Segmented } from '../common/Segmented';
import { Swatches } from '../common/Swatches';
import { LengthDropdown } from '../Test/LengthDropdown';

import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

import type { SettingsEditor } from '../../hooks/useSettingsEditor';

/**
 * Builds a segmented control's choices.
 * @param labels - Each choice's value and label
 * @returns The choices
 */
function choices<const T extends string>(...labels: [T, string][]): { value: T; label: string }[] {
  return labels.map(([value, label]) => ({ value, label }));
}

interface GroupProps {
  /** Settings' editor, which every control saves through. */
  editor: SettingsEditor;
}

/**
 * Test: the default test and how a test looks and behaves while you type, each a dropdown or a segmented control.
 * @param props - Settings' editor
 * @returns The Test section
 */
export const TestGroup: React.FC<GroupProps> = ({ editor }) => {
  const settings = usePlayer((state) => state.settings);

  return (
    <SettingsSection id="settings-test" title="Test" group="test">
      <SettingRow title="Default test" help="What loads when you open Typurr." phoneHelp={null} setting="defaultTest">
        <LengthDropdown label="Default test" value={settings.defaultTest} onPick={(value) => editor.set('defaultTest', value)} align="end" />
      </SettingRow>
      <SettingRow title="Quick restart" help="The key that throws away a test and starts fresh." setting="quickRestart">
        <Segmented tone="plain" label="Quick restart" options={choices(['tab', 'Tab'], ['off', 'Off'])} value={settings.quickRestart} onChange={(value) => editor.set('quickRestart', value)} />
      </SettingRow>
      <SettingRow title="Caret" setting="caret">
        <Segmented tone="plain" label="Caret" options={choices(['line', 'Line'], ['block', 'Block'], ['under', 'Under'])} value={settings.caret} onChange={(value) => editor.set('caret', value)} />
      </SettingRow>
      <SettingRow title="Time left" setting="timeLeft">
        <Segmented tone="plain" label="Time left" options={choices(['number', 'Number'], ['bar', 'Bar'], ['off', 'Off'])} value={settings.timeLeft} onChange={(value) => editor.set('timeLeft', value)} />
      </SettingRow>
      <SettingRow title="Live speed" help="Off keeps the screen calm. Your results don't change." phoneHelp="Off keeps the screen calm." setting="liveSpeed">
        <Segmented
          label="Live speed"
          tone="plain"
          options={choices(['on', 'On'], ['off', 'Off'])}
          value={settings.liveSpeed ? 'on' : 'off'}
          onChange={(value) => editor.set('liveSpeed', value === 'on')}
        />
      </SettingRow>
      <SettingRow title="Text size" setting="textSize">
        <Segmented tone="plain" label="Text size" options={choices(['s', 'S'], ['m', 'M'], ['l', 'L'])} value={settings.textSize} onChange={(value) => editor.set('textSize', value)} />
      </SettingRow>
    </SettingsSection>
  );
};

/**
 * Look and sound: the cat whose look the site wears, with its six colors and a link to the cafe, Reduce motion and Sound.
 * @param props - Settings' editor
 * @returns The Look and sound section
 */
export const LookGroup: React.FC<GroupProps> = ({ editor }) => {
  const worn = usePlayer((state) => state.worn);
  const reduceMotion = usePlayer((state) => state.reduceMotion);
  const sound = usePlayer((state) => state.sound);

  return (
    <SettingsSection id="settings-look" title="Look and sound" group="look">
      <SettingRow title={worn ? `Wearing ${catName(worn)}` : 'No look yet'} help="Every look comes from a cat.">
        <span className="flex flex-none items-center gap-3">
          {worn && <Swatches cat={worn} />}
          <Link to="/cafe" className="lnk tap relative text-ui">
            Cafe
          </Link>
        </span>
      </SettingRow>
      <SettingRow title="Reduce motion" help="Kept on this device, not in your account." phoneHelp="Kept on this device." setting="reduceMotion">
        <Segmented tone="plain" label="Reduce motion" options={choices(['device', 'Device'], ['on', 'On'], ['off', 'Off'])} value={reduceMotion} onChange={(value) => editor.setOnDevice('reduceMotion', value)} />
      </SettingRow>
      <SettingRow title="Sound" help="For gifts and boxes. Kept on this device." phoneHelp="For gifts and boxes." setting="sound">
        <Segmented tone="plain" label="Sound" options={choices(['on', 'On'], ['off', 'Off'])} value={sound ? 'on' : 'off'} onChange={(value) => editor.setOnDevice('sound', value === 'on')} />
      </SettingRow>
    </SettingsSection>
  );
};
