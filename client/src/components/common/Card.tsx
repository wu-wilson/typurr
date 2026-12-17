import React from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement>;

/**
 * A card: white, a hairline border, 8px corners and the soft card shadow.
 * @param props - Any attributes and its content
 * @returns The card, `relative` so a cat can perch on its top edge (`CatPerch`)
 */
export const Card: React.FC<CardProps> = ({ className = '', ...rest }) => (
  <div className={`relative rounded border border-line bg-surface shadow-card ${className}`} {...rest} />
);
