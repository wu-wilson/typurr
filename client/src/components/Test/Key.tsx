import React from 'react';

interface KeyProps {
  children: string;
  className?: string;
}

/**
 * A key cap, like tab or esc in a shortcut hint, drawn by the base `kbd` style, and quieter inside a primary button.
 * @param props - The key's name and classes
 * @returns The key cap
 */
export const Key: React.FC<KeyProps> = ({ children, className = '' }) => <kbd className={className}>{children}</kbd>;
