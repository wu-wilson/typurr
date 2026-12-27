import React from 'react';

import { useEditor } from './editorContext';
import { LiveRegion } from '../common/LiveRegion';
import { ChangeLine } from '../Notices/ChangeLine';

import { useIntoView } from '../../hooks/useIntoView';

import type { SettingKey } from '../../hooks/useSettingsEditor';

interface SettingRowProps {
  title: string;
  help?: string;
  phoneHelp?: string | null;
  setting?: SettingKey;
  failed?: boolean;
  children?: React.ReactNode;
}

export const SettingRow: React.FC<SettingRowProps> = ({ title, help, phoneHelp, setting, failed = false, children }) => {
  const editor = useEditor();
  const refused = failed || (setting !== undefined && editor?.failed === setting);
  const saved = setting && !refused && editor?.saved?.key === setting ? editor.saved : null;
  const quiet = saved !== null || refused;
  const line = 'mt-0.5 text-balance text-label text-ink-3';
  const nameRef = useIntoView(refused);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line-soft py-3.5">
      <div ref={nameRef} className="flex max-w-full flex-1 flex-col">
        <b className="w-max max-w-full text-body font-medium">{title}</b>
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
