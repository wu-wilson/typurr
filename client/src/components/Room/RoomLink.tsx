import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { openInPlace } from '../../hooks/useCafeNav';

import { focusMain, isFocusLost } from '../../lib/focus';

let unmountedWithFocus: string | null = null;

export interface RoomLinkTarget {
  to: string;
  tag: string;
  onOpen: () => void;
}

interface RoomLinkProps extends RoomLinkTarget {
  label: string;
  style: React.CSSProperties;
  children: React.ReactNode;
  ref?: (link: HTMLAnchorElement | null) => void;
}

export const RoomLink: React.FC<RoomLinkProps> = ({ to, label, tag, style, children, onOpen, ref }) => {
  const [named, setNamed] = useState(false);
  const tapped = useRef(false);
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const setLink = useCallback(
    (link: HTMLAnchorElement | null) => {
      linkRef.current = link;
      ref?.(link);
    },
    [ref],
  );

  useLayoutEffect(() => {
    const link = linkRef.current;
    if (unmountedWithFocus === to) {
      unmountedWithFocus = null;
      if (isFocusLost()) link?.focus({ preventScroll: true });
    }
    return () => {
      if (document.activeElement !== link) return;
      unmountedWithFocus = to;
      window.setTimeout(() => {
        if (unmountedWithFocus !== to) return;
        unmountedWithFocus = null;
        if (isFocusLost()) focusMain();
      });
    };
  }, [to]);

  const fitTag = useCallback(() => {
    const tag = tagRef.current;
    const room = tag?.closest('[data-room]');
    const view = room?.parentElement;
    if (!tag || !room || !view) return;
    const [box, inRoom, shown] = [tag, room, view].map((element) => element.getBoundingClientRect());
    const nudged = parseFloat(tag.style.marginLeft) || 0;
    const left = box.left - nudged;
    const start = Math.max(inRoom.left, shown.left);
    const end = Math.min(inRoom.right, shown.right);
    const next = left < start ? Math.ceil(start - left) : Math.min(0, Math.floor(end - left - box.width));
    if (next !== nudged) tag.style.marginLeft = `${next}px`;
  }, []);
  useLayoutEffect(fitTag);
  useEffect(() => {
    const tag = tagRef.current;
    const view = tag?.closest('[data-room]')?.parentElement;
    if (!tag || !view) return;
    const handleScroll = (): void => {
      if (getComputedStyle(tag).visibility === 'visible') fitTag();
    };
    view.addEventListener('scroll', handleScroll, { passive: true });
    return () => view.removeEventListener('scroll', handleScroll);
  }, [fitTag]);

  useEffect(() => {
    if (!named) return;
    const clear = (): void => setNamed(false);
    document.addEventListener('pointerdown', clear);
    return () => document.removeEventListener('pointerdown', clear);
  }, [named]);

  const handlePointerDown = (event: React.PointerEvent): void => {
    tapped.current = event.pointerType !== 'mouse';
    if (named) event.stopPropagation();
  };
  const handleClick = (event: React.MouseEvent): void => {
    const byKeyOrScreenReader = event.detail === 0;
    if (tapped.current && !named && !byKeyOrScreenReader) {
      event.preventDefault();
      setNamed(true);
      return;
    }
    setNamed(false);
    openInPlace(event, onOpen);
  };

  return (
    <Link
      ref={setLink}
      to={to}
      aria-label={label}
      className={`group scroll-mt-8 hover:z-[var(--raised,100)]! focus-visible:z-[var(--raised,100)]! ${named ? 'z-[var(--raised,100)]!' : ''}`}
      style={style}
      onPointerEnter={fitTag}
      onFocus={fitTag}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {children}
      <span
        ref={tagRef}
        className={`tip bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap py-1 font-medium group-hover:visible group-focus-visible:visible ${named ? 'visible' : 'invisible'}`}
      >
        {tag}
      </span>
    </Link>
  );
};
