import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { DropdownList } from './DropdownList';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useEscape } from '../../hooks/useEscape';

import { isFocusLost } from '../../lib/focus';

import type { DropdownGroup } from './DropdownList';

interface DropdownProps {
  /** Names the list and heads its sheet, like Default test. */
  label: string;
  /** The trigger's spoken name, with the current choice, like Default test, 30 seconds. */
  spoken: string;
  groups: DropdownGroup[];
  value: string;
  onPick: (value: string) => void;
  /** Lines the menu up with the trigger's start, or with its end where the trigger ends a row. */
  align?: 'start' | 'end';
  disabled?: boolean;
  /** The current choice as the trigger shows it, with any number in Chivo Mono. */
  children: React.ReactNode;
}

/**
 * A dropdown: a trigger with the current choice, opening a menu under it from desktop up and a sheet on a phone.
 * @param props - The list's and the trigger's names, the choices, the current one, the pick handler, the menu's side,
 *   whether it's disabled, and the current choice as shown
 * @returns The trigger, and its list while open
 */
export const Dropdown: React.FC<DropdownProps> = ({ label, spoken, groups, value, onPick, align = 'start', disabled = false, children }) => {
  // The layout the list opened in, a phone's sheet or desktop's menu, or null while it's closed.
  const [openedOnPhone, setOpenedOnPhone] = useState<boolean | null>(null);
  const phone = useBreakpoint() === 'phone';
  const open = openedOnPhone === phone;
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menu = open && !phone;

  // A turn that switches the layout has already taken the list away, so it stays closed when the layout comes back,
  // and focus the list held goes back to the trigger.
  useLayoutEffect(() => {
    if (openedOnPhone === null || openedOnPhone === phone) return;
    setOpenedOnPhone(null);
    if (isFocusLost()) buttonRef.current?.focus();
  }, [openedOnPhone, phone]);

  // Picking, the trigger, Esc and a sheet's Done or scrim close it with focus back on the trigger. A click outside
  // desktop's menu or tabbing away leaves focus where it went. A phone's sheet holds the page inert until it's gone, so
  // it goes first, even where a tap left the trigger unfocused.
  const close = (): void => {
    flushSync(() => setOpenedOnPhone(null));
    // Keys may have moved the page through a long list, so focus brings the trigger back into view.
    buttonRef.current?.focus();
  };
  useEscape(close, menu);

  useEffect(() => {
    if (!menu) return;
    const handlePointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Node && !boxRef.current?.contains(event.target)) setOpenedOnPhone(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [menu]);

  // Picking the current choice closes it too, and changes nothing.
  const handlePick = (picked: string): void => {
    close();
    if (picked !== value) onPick(picked);
  };
  // Tabbing out of the menu closes it, so it never covers what's under it. A window that loses focus leaves it open, since
  // focus comes back to the list with it. A phone's sheet lives outside the box.
  const handleBlur = (event: React.FocusEvent): void => {
    const inside = event.relatedTarget instanceof Node && boxRef.current?.contains(event.relatedTarget);
    if (menu && !inside && document.hasFocus()) setOpenedOnPhone(null);
  };
  // A press on the trigger or the menu leaves focus on the list. Safari never focuses a pressed button, so the list's blur
  // would close the menu as the press lands, and the click would open it again.
  const handleMouseDown = (event: React.MouseEvent): void => {
    if (menu) event.preventDefault();
  };
  const list = <DropdownList groups={groups} value={value} onPick={handlePick} label={label} />;

  return (
    <div ref={boxRef} onBlur={handleBlur} onMouseDown={handleMouseDown} className="relative flex flex-none">
      <button
        ref={buttonRef}
        type="button"
        aria-label={spoken}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? close() : setOpenedOnPhone(phone))}
        className="field-ring tap group relative inline-flex h-11 items-center gap-2 whitespace-nowrap rounded pl-3 pr-2.5 text-ui text-ink-2 shadow-strong disabled:cursor-default disabled:bg-wash disabled:text-ink-4 disabled:shadow-none md:h-8"
      >
        {children}
        <Icon name="down" size={14} className="ml-auto text-ink-3 group-disabled:text-ink-4" />
      </button>
      {menu && (
        <div className={`absolute top-[calc(100%+6px)] z-dropdown w-60 rounded bg-surface p-1.5 shadow-menu ${align === 'end' ? 'right-0' : 'left-0'}`}>{list}</div>
      )}
      <Sheet open={open && phone} onClose={close} title={label}>
        {list}
      </Sheet>
    </div>
  );
};
