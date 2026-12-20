import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { focusMain, isFocusLost } from '../../lib/focus';

/** Where a link in a room led as it went with focus, kept for that moment, so the same cat drawn again takes focus. */
let focusedTo: string | null = null;

/** Where a cat in the room leads: its page, named in a tag, which opens in place so the cafe keeps its place. */
export interface RoomLinkTarget {
  to: string;
  /** The tag's words, like its name. */
  tag: string;
  /** Opens the page in place of following the link. A click with a modifier, like opening a new tab, follows it. */
  onOpen: () => void;
}

interface RoomLinkProps extends RoomLinkTarget {
  /** Names it, like Miso on top of the cat tower. */
  label: string;
  /** Where it sits in the room. */
  style: React.CSSProperties;
  /** The cat, or the bonded pair's bed. */
  children: React.ReactNode;
  /** The link, which a walking cat carries along with it. */
  ref?: (link: HTMLAnchorElement | null) => void;
}

/**
 * Something in a room that opens a page in place, like a cat in the cafe, named in a small ink tag on hover or focus.
 * @param props - Where it goes, its tag and what opens it in place, its spoken name, where it sits, what it shows, and a
 *   ref to the link
 * @returns The link
 */
export const RoomLink: React.FC<RoomLinkProps> = ({ to, label, tag, style, children, onOpen, ref }) => {
  const [named, setNamed] = useState(false);
  // Whether the last press was a tap, read in the click that follows it.
  const touch = useRef(false);
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const setLink = useCallback(
    (link: HTMLAnchorElement | null) => {
      linkRef.current = link;
      ref?.(link);
    },
    [ref],
  );

  // A cat drawn again takes the focus its last link had as it went, and focus on one that leaves the room goes to `main`.
  useLayoutEffect(() => {
    const link = linkRef.current;
    if (focusedTo === to) {
      focusedTo = null;
      if (isFocusLost()) link?.focus({ preventScroll: true });
    }
    return () => {
      if (document.activeElement !== link) return;
      focusedTo = to;
      setTimeout(() => {
        if (focusedTo !== to) return;
        focusedTo = null;
        if (isFocusLost()) focusMain();
      });
    };
  }, [to]);

  // The tag stays whole inside the part of the room on screen, as a long name by the counter would cross its end. It's
  // measured after every draw and as it shows, then on every pan while it shows, since the room's width, the cat's place
  // and a phone's pan change. Whole pixels, so measuring again changes nothing.
  const fitTag = useCallback(() => {
    const tag = tagRef.current;
    const room = tag?.closest('[data-room]');
    // What shows the room: the scroller that pans it where it's wider than the screen.
    const view = room?.parentElement;
    if (!tag || !room || !view) return;
    const [box, inRoom, shown] = [tag, room, view].map((element) => element.getBoundingClientRect());
    // How far it already sits in (px), set on the tag itself so a pan or a hover never draws the link again.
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
    // A hidden tag waits until it shows, so a pan with eight cats out measures one tag at most.
    const handleScroll = (): void => {
      if (getComputedStyle(tag).visibility === 'visible') fitTag();
    };
    view.addEventListener('scroll', handleScroll, { passive: true });
    return () => view.removeEventListener('scroll', handleScroll);
  }, [fitTag]);

  // A tag named by a tap goes once a tap lands anywhere else.
  useEffect(() => {
    if (!named) return;
    const clear = (): void => setNamed(false);
    document.addEventListener('pointerdown', clear);
    return () => document.removeEventListener('pointerdown', clear);
  }, [named]);

  const handlePointerDown = (event: React.PointerEvent): void => {
    touch.current = event.pointerType !== 'mouse';
    // The second tap opens it, so it mustn't clear the tag on its way.
    if (named) event.stopPropagation();
  };
  const handleClick = (event: React.MouseEvent): void => {
    // On a touch screen the first tap names it and a second opens it, so exploring the room never jumps away by accident.
    // A click with no press behind it (detail 0) came from a key or a screen reader, which opens it at once.
    if (touch.current && !named && event.detail !== 0) {
      event.preventDefault();
      setNamed(true);
      return;
    }
    // Opening it takes the tag down, since a page opened beside the cafe leaves the room on screen.
    setNamed(false);
    // One with a modifier, like opening a new tab, is left to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen();
  };

  return (
    // Raised while its tag shows, since a walk's transform makes the link a layer of its own that holds the tag in. The
    // tag is compact, so a cat napping on the windowsill at 2x keeps all of it inside the room.
    <Link
      ref={setLink}
      to={to}
      aria-label={label}
      className={`group hover:z-tip focus-visible:z-tip ${named ? 'z-tip' : ''}`}
      style={style}
      onPointerEnter={fitTag}
      onFocus={fitTag}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {children}
      <span
        ref={tagRef}
        className={`absolute bottom-full left-1/2 z-tip mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2.5 py-1 text-caption font-medium text-white shadow-pop group-hover:visible group-focus-visible:visible ${named ? 'visible' : 'invisible'}`}
      >
        {tag}
      </span>
    </Link>
  );
};
