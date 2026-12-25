import React from 'react';

import { useEditor } from './editorContext';
import { LiveRegion } from '../common/LiveRegion';
import { ChangeLine } from '../Notices/ChangeLine';

import { useIntoView } from '../../hooks/useIntoView';

import type { SettingKey } from '../../hooks/useSettingsEditor';

interface SettingRowProps {
  title: string;
  /** One line on what it does, where the name alone isn't obvious. */
  help?: string;
  /** A phone's shorter line in help's place, or null for none. Left out, a phone shows help. */
  phoneHelp?: string | null;
  /** The setting it changes, so Saved, or the line for a change that didn't save, shows under its name. */
  setting?: SettingKey;
  /** Whether a change made here didn't save, for a row that saves without Settings' editor, like the profile picture's. */
  failed?: boolean;
  /** The control on the right, and anything that opens under the row, like the profile picture's picker. */
  children?: React.ReactNode;
}

/**
 * One setting: its name, a line on what it does when that isn't obvious, and its control at the right.
 * @param props - The name, its help lines, the setting it saves or whether its own change didn't, and its control
 * @returns The row over a hairline, its name on one line wherever the row can hold it, so on a narrow phone a control too
 *   wide to sit beside it drops under it
 */
export const SettingRow: React.FC<SettingRowProps> = ({ title, help, phoneHelp, setting, failed = false, children }) => {
  const editor = useEditor();
  const refused = failed || (setting !== undefined && editor?.failed === setting);
  const saved = setting && !refused && editor?.saved?.key === setting ? editor.saved : null;
  const quiet = saved !== null || refused;
  const line = 'mt-0.5 text-balance text-label text-ink-3';
  // A picker open under its row can run longer than the window, so a pick that didn't save brings its line back into view.
  const nameRef = useIntoView(refused);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line-soft py-3.5">
      <div ref={nameRef} className="flex max-w-full flex-1 flex-col">
        <b className="w-max max-w-full text-body font-medium">{title}</b>
        {/* Saved takes the help line's place for two seconds once a change saves, and a change that didn't save says so
            there until another is sent. Only those are announced, so the help line coming back stays quiet. */}
        <LiveRegion className="flex flex-col">
          {saved && <span className={`${line} fade ${saved.fading ? 'opacity-0' : ''}`}>Saved</span>}
        </LiveRegion>
        <ChangeLine failed={refused} className="mt-0.5" />
        {!quiet && help && <span className={`${line} ${phoneHelp === undefined ? '' : 'max-md:hidden'}`}>{help}</span>}
        {!quiet && phoneHelp && <span className={`${line} md:hidden`}>{phoneHelp}</span>}
      </div>
      {children}
    </div>
  );
};
