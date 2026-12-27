import React from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement>;

export const Card: React.FC<CardProps> = ({ className = '', ...rest }) => (
  <div className={`relative rounded border border-line bg-surface shadow-card ${className}`} {...rest} />
);
