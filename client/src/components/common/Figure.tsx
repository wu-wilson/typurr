import React from 'react';

interface FigureProps {
  value: string;
}

export const Figure: React.FC<FigureProps> = ({ value }) => {
  const [whole, fraction] = value.split('.');

  return (
    <>
      {whole}
      {fraction !== undefined && (
        <>
          <span className="mx-[-0.17em]">.</span>
          {fraction}
        </>
      )}
    </>
  );
};
