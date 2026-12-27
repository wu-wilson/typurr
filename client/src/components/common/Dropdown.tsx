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
  label: string;
  spoken: string;
  groups: DropdownGroup[];
  value: string;
  onPick: (value: string) => void;
  align?: 'start' | 'end';
  disabled?: boolean;
  children: React.ReactNode;
}

export const Dropdown: React.FC<DropdownProps> = ({ label, spoken, groups, value, onPick, align = 'start', disabled = false, children }) => {
  const [openedOnPhone, setOpenedOnPhone] = useState<boolean | null>(null);
  const phone = useBreakpoint() === 'phone';
  const open = openedOnPhone === phone;
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menu = open && !phone;

  useLayoutEffect(() => {
    if (openedOnPhone === null || openedOnPhone === phone) return;
    setOpenedOnPhone(null);
    if (isFocusLost()) buttonRef.current?.focus();
  }, [openedOnPhone, phone]);

  const close = (): void => {
    flushSync(() => setOpenedOnPhone(null));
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

  const handlePick = (picked: string): void => {
    close();
    if (picked !== value) onPick(picked);
  };
  const handleBlur = (event: React.FocusEvent): void => {
    const inside = event.relatedTarget instanceof Node && boxRef.current?.contains(event.relatedTarget);
    if (menu && !inside && document.hasFocus()) setOpenedOnPhone(null);
  };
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
        className="field-ring tap group relative inline-flex h-11 items-center gap-2 whitespace-nowrap rounded pl-3 pr-2.5 text-ui text-ink-2 shadow-strong disabled:bg-wash disabled:text-ink-4 disabled:shadow-none md:h-8"
      >
        {children}
        <Icon name="down" size={14} className="text-ink-3 group-disabled:text-ink-4" />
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
