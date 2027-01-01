import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { Section } from '../common/Section';
import { CHANGE_FAILED } from '../Notices/copy';

import { useIntoView } from '../../hooks/useIntoView';

import { isFocusLost } from '../../lib/focus';

import type { SettingGroup, SettingsEditor } from '../../hooks/useSettingsEditor';

interface ResettableSectionProps {
  id: string;
  title: string;
  group: SettingGroup;
  editor: SettingsEditor;
  children: React.ReactNode;
}

export const ResettableSection: React.FC<ResettableSectionProps> = ({ id, title, group, editor, children }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const undoShown = useRef(false);
  const reset = editor.reset === group;
  const failed = editor.failed === group;
  const canReset = !reset && editor.changed(group);
  const lineRef = useIntoView(failed);

  const handleReset = (): void => {
    flushSync(() => editor.resetGroup(group));
    undoRef.current?.focus();
  };

  const handleUndo = (): void => {
    flushSync(() => editor.undo());
    resetRef.current?.focus();
  };

  useEffect(() => {
    if (isFocusLost() && ((undoShown.current && !reset) || failed)) (resetRef.current ?? sectionRef.current)?.focus({ preventScroll: true });
    undoShown.current = reset;
  }, [reset, failed, canReset]);

  return (
    <Section ref={sectionRef} id={id} title={title}>
      {children}
      {canReset && (
        <button ref={resetRef} type="button" onClick={handleReset} className="lnk tap relative mt-3 text-left text-small">
          Reset {title.toLowerCase()} settings
        </button>
      )}
      <LiveRegion ref={lineRef}>
        {reset && (
          <Message
            tone="news"
            title={`${title} settings are back to how they started.`}
            action={
              <button ref={undoRef} type="button" onClick={handleUndo} className="lnk tap relative">
                Undo
              </button>
            }
            className="pt-3"
          />
        )}
        {failed && <Message title={CHANGE_FAILED} className="pt-3" />}
      </LiveRegion>
    </Section>
  );
};
