import React from 'react';

/** How a message sits: a quiet note on the wash, or a line beside what it's about. */
type MessageVariant = 'note' | 'line';

const VARIANTS: Record<MessageVariant, string> = {
  note: 'rounded bg-wash py-2.5 pl-4 pr-2.5 text-ui min-h-11',
  line: 'text-small',
};

interface MessageProps {
  /** What happened, in medium weight. */
  title: React.ReactNode;
  /** What's safe, right after. */
  children?: React.ReactNode;
  /** One next step at most, like a Try again button or a Sign in link: right after the words, or at a note's right end. */
  action?: React.ReactNode;
  /** `error` sets the title in the error color, for something that failed. `news` keeps it in ink. */
  tone?: 'error' | 'news';
  variant?: MessageVariant;
  className?: string;
}

/**
 * A message in place: what happened, what's safe, and at most one next step, never a popup and never an icon.
 * @param props - The title, what's safe, the next step, the tone, the variant and classes
 * @returns The message, for a `LiveRegion` that stays mounted to announce it as it appears
 */
export const Message: React.FC<MessageProps> = ({ title, children, action, tone = 'error', variant = 'line', className = '' }) => (
  <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-ink-2 ${VARIANTS[variant]} ${className}`}>
    <p className={`min-w-0 text-pretty ${variant === 'note' ? 'flex-1' : ''}`}>
      <b className={`font-medium ${tone === 'error' ? 'text-err' : 'text-ink'}`}>{title}</b>
      {children && <> {children}</>}
    </p>
    {action && <div className="flex flex-none items-center">{action}</div>}
  </div>
);
