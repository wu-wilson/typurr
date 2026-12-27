import React from 'react';

interface MessageProps {
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  tone?: 'error' | 'news';
  className?: string;
}

export const Message: React.FC<MessageProps> = ({ title, children, action, tone = 'error', className = '' }) => (
  <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-small text-ink-2 ${className}`}>
    <p className="min-w-0 text-pretty">
      <b className={`font-medium ${tone === 'error' ? 'text-err' : 'text-ink'}`}>{title}</b>
      {children && <> {children}</>}
    </p>
    {action && <div className="flex flex-none items-center">{action}</div>}
  </div>
);
