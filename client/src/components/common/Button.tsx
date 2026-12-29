import React from 'react';
import { Link } from 'react-router';

import type { LinkProps } from 'react-router';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerFilled';

type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  dangerFilled: 'btn-danger-filled',
};

const SIZES: Record<ButtonSize, string> = { sm: 'btn-sm', md: '', lg: 'btn-lg' };

interface ButtonLook {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
}

function buttonClass({ variant = 'primary', size = 'md', full = false }: ButtonLook, extra = ''): string {
  return `btn tap ${VARIANTS[variant]} ${SIZES[size]} ${full ? 'w-full' : ''} ${extra}`;
}

interface ButtonProps extends ButtonLook, React.ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: React.Ref<HTMLButtonElement>;
}

export const Button: React.FC<ButtonProps> = ({ variant, size, full, className, type = 'button', onClick, ...rest }) => (
  <button type={type} className={buttonClass({ variant, size, full }, className)} onClick={rest['aria-disabled'] ? undefined : onClick} {...rest} />
);

interface ButtonLinkProps extends ButtonLook, LinkProps {}

export const ButtonLink: React.FC<ButtonLinkProps> = ({ variant, size, full, className, ...rest }) => (
  <Link className={buttonClass({ variant, size, full }, className)} {...rest} />
);
