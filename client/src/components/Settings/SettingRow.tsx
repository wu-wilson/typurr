import React from 'react';

import { LiveRegion } from '../common/LiveRegion';
import { ChangeLine } from '../Notices/ChangeLine';

import { useIntoView } from '../../hooks/useIntoView';

import type { SettingStatus } from '../../hooks/useSettingsEditor';

interface SettingRowProps {
  title: string;
  help?: string;
  phoneHelp?: string | null;
  status?: SettingStatus;
  children?: React.ReactNode;
}

export const SettingRow: React.FC<SettingRowProps> = ({ title, help, phoneHelp, status = 'idle', children }) => {
  const idle = status === 'idle';
  const saved = status === 'saved' || status === 'fading';
  const failed = status === 'failed';
  const line = 'mt-0.5 text-balance text-label text-ink-3';
  const nameRef = useIntoView(failed);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line-soft py-3.5">
      <div ref={nameRef} className="flex max-w-full flex-1 flex-col">
        <b className="w-max max-w-full text-body font-medium">{title}</b>
        <LiveRegion className="flex flex-col">
          {saved && <span className={`${line} fade ${status === 'fading' ? 'opacity-0' : ''}`}>Saved</span>}
        </LiveRegion>
        <ChangeLine failed={failed} className="mt-0.5" />
        {idle && help && <span className={`${line} ${phoneHelp === undefined ? '' : 'max-md:hidden'}`}>{help}</span>}
        {idle && phoneHelp && <span className={`${line} md:hidden`}>{phoneHelp}</span>}
      </div>
      {children}
    </div>
  );
};
