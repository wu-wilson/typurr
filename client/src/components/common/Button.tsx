import React from 'react';
import { Link } from 'react-router';

import type { LinkProps } from 'react-router';

/** Primary is the screen's one filled button, and dangerFilled, a typed confirm's once it's ready, takes its place. */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerFilled';

/** At least 30, 36 or 42px tall. Every size takes a 44px tap below 768px and on a touch screen. */
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  dangerFilled: 'btn-danger-filled',
};

const SIZES: Record<ButtonSize, string> = { sm: 'btn-sm', md: '', lg: 'btn-lg' };

/** The look shared by `Button` and `ButtonLink`. */
interface ButtonLook {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Fills its row's width, as the shop's buy button and a cat page's do. */
  full?: boolean;
}

/**
 * The classes for a button's look, plus any extra.
 * @param look - The variant, size and width
 * @param extra - More classes
 * @returns The class list
 */
function buttonClass({ variant = 'primary', size = 'md', full = false }: ButtonLook, extra = ''): string {
  return `btn tap ${VARIANTS[variant]} ${SIZES[size]} ${full ? 'w-full' : ''} ${extra}`;
}

interface ButtonProps extends ButtonLook, React.ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: React.Ref<HTMLButtonElement>;
}

/**
 * A button with 8px corners. Disabled, it rests on the wash with quiet text, and its label still says why.
 * @param props - The look, then any button attributes and a ref
 * @returns The button
 */
export const Button: React.FC<ButtonProps> = ({ variant, size, full, className, type = 'button', ...rest }) => (
  <button type={type} className={buttonClass({ variant, size, full }, className)} {...rest} />
);

interface ButtonLinkProps extends ButtonLook, LinkProps {}

/**
 * A link that looks like a button, for an action that goes somewhere, like Back to typing.
 * @param props - The look, then any link props
 * @returns The link
 */
export const ButtonLink: React.FC<ButtonLinkProps> = ({ variant, size, full, className, ...rest }) => (
  <Link className={buttonClass({ variant, size, full }, className)} {...rest} />
);
