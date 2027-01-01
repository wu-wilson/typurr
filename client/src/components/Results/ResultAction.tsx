import React from 'react';

import { Button } from '../common/Button';

import { useBreakpoint } from '../../hooks/useBreakpoint';

interface ResultActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: React.Ref<HTMLButtonElement>;
  variant?: 'secondary' | 'ghost';
}

export const ResultAction: React.FC<ResultActionProps> = ({ variant = 'secondary', className = '', onClick, ...rest }) => {
  const phone = useBreakpoint() === 'phone';
  if (!phone) return <Button variant={variant} className={className} onClick={onClick} {...rest} />;
  return <button type="button" className={`lnk min-h-11 ${className}`} onClick={rest['aria-disabled'] ? undefined : onClick} {...rest} />;
};
