import React from 'react';

import { Tooltip } from '../common/Tooltip';

import { formatTenths } from '../../lib/format';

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

interface PercentProps {
  value: number;
  large?: boolean;
}

export const Percent: React.FC<PercentProps> = ({ value, large = false }) => (
  <>
    <Figure value={formatTenths(value)} />
    <span className={large ? 'ml-[0.1em] text-[0.5em] tracking-normal' : ''}>%</span>
  </>
);

interface ResultStatProps {
  label: string;
  tip?: React.ReactNode;
  valueClassName?: string;
  children: React.ReactNode;
}

export const ResultStat: React.FC<ResultStatProps> = ({ label, tip, valueClassName = 'mt-0.5 text-figure text-ink', children }) => (
  <div className="flex flex-col">
    <dt className="group text-label text-ink-3">
      {tip ? (
        <Tooltip tip={tip}>
          <button type="button" className="tap relative text-left">
            <span className="group-has-[[role=tooltip]:not([hidden])]:shadow-[inset_0_-1px_0_var(--ink)]">{label}</span>
          </button>
        </Tooltip>
      ) : (
        label
      )}
    </dt>
    <dd className={`whitespace-nowrap font-mono ${valueClassName}`}>{children}</dd>
  </div>
);
