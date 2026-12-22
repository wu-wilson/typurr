import React from 'react';

interface MessageProps {
  /** What happened, in medium weight. */
  title: React.ReactNode;
  /** What's safe, right after. */
  children?: React.ReactNode;
  /** One next step at most, right after the words, like a Try again button. */
  action?: React.ReactNode;
  /** `error` sets the title in the error color, for something that failed. `news` keeps it in ink. */
  tone?: 'error' | 'news';
  className?: string;
}

/**
 * A message beside what it's about: what happened, what's safe, and at most one next step, never a popup and never an icon.
 * @param props - The title, what's safe, the next step, the tone and classes
 * @returns The message, for a `LiveRegion` that stays mounted to announce it as it appears
 */
export const Message: React.FC<MessageProps> = ({ title, children, action, tone = 'error', className = '' }) => (
  <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-small text-ink-2 ${className}`}>
    <p className="min-w-0 text-pretty">
      <b className={`font-medium ${tone === 'error' ? 'text-err' : 'text-ink'}`}>{title}</b>
      {children && <> {children}</>}
    </p>
    {action && <div className="flex flex-none items-center">{action}</div>}
  </div>
);
