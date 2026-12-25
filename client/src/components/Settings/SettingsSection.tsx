import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

import { useEditor } from './editorContext';
import { LiveRegion } from '../common/LiveRegion';
import { Message } from '../common/Message';
import { CHANGE_FAILED } from '../Notices/copy';

import { useIntoView } from '../../hooks/useIntoView';

import { isFocusLost } from '../../lib/focus';

import type { SettingGroup } from '../../hooks/useSettingsEditor';

interface SettingsSectionProps {
  /** The section's anchor, which the side list scrolls to. */
  id: string;
  /** Its label, which names it in its Reset link and its Undo line too. */
  title: string;
  /** The group whose Reset link it ends with, once something in it changes. */
  group?: SettingGroup;
  children: React.ReactNode;
}

/**
 * A group of settings under its section label, ending with a Reset link once something in it changes.
 * @param props - The anchor, the label, the group and the rows
 * @returns The section, with Undo after a reset, or in its place the line for a reset or an undo that didn't save
 */
export const SettingsSection: React.FC<SettingsSectionProps> = ({ id, title, group, children }) => {
  const editor = useEditor();
  const sectionRef = useRef<HTMLElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const undoShown = useRef(false);
  const reset = group && editor?.reset?.group === group ? editor.reset : null;
  const failed = group !== undefined && editor?.failed === group;
  const canReset = Boolean(group && editor && !reset && editor.changed(group));
  const lineRef = useIntoView(failed);

  // Reset offers Undo, which takes focus, and Undo hands it back to Reset.
  const handleReset = (): void => {
    if (!group || !editor) return;
    flushSync(() => editor.resetGroup(group));
    undoRef.current?.focus();
  };

  const handleUndo = (): void => {
    if (!editor) return;
    flushSync(() => editor.undo());
    resetRef.current?.focus();
  };

  // A reset that didn't save takes Undo away, and an undo that didn't save can take Reset away with what it put back,
  // once the last of it comes back, so the focus either had goes to Reset, or to the section when Reset went too. The
  // page stays where the player has scrolled it since.
  useEffect(() => {
    if (isFocusLost() && ((undoShown.current && !reset) || failed)) (resetRef.current ?? sectionRef.current)?.focus({ preventScroll: true });
    undoShown.current = reset !== null;
  }, [reset, failed, canReset]);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className="mb-7 last:mb-0 focus:no-ring"
    >
      <h2 id={`${id}-title`} className="mb-1 text-eyebrow uppercase text-ink-3">
        {title}
      </h2>
      {children}
      {canReset && (
        <button ref={resetRef} type="button" onClick={handleReset} className="lnk tap relative mt-3 text-left text-small">
          Reset {title.toLowerCase()} settings
        </button>
      )}
      {group && editor && (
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
      )}
    </section>
  );
};
