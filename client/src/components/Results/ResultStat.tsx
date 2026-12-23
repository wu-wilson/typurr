import React from 'react';

import { Tooltip } from '../common/Tooltip';

import { formatTenths } from '../../lib/format';

interface FigureProps {
  /** The figure as text, like 97.8. */
  value: string;
}

/**
 * A figure with its decimal point pulled in, so 97.8 reads tight.
 * @param props - The figure
 * @returns The figure
 */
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
  /** 0 to 100. */
  value: number;
  /** Sets the % at half size a little apart, as a result's large figures do. */
  large?: boolean;
}

/**
 * A percent as a figure shows it, to one decimal and dropping a trailing .0.
 * @param props - The percent and whether it's a large figure's
 * @returns The percent, with the point pulled in so 99.6% reads tight
 */
export const Percent: React.FC<PercentProps> = ({ value, large = false }) => (
  <>
    <Figure value={formatTenths(value)} />
    <span className={large ? 'ml-[0.1em] text-[0.5em] tracking-normal' : ''}>%</span>
  </>
);

interface ResultStatProps {
  label: string;
  /** A short tip on the label, on hover, focus or a tap. */
  tip?: React.ReactNode;
  /** The figure's size and color, a 17px figure in ink by default. */
  valueClassName?: string;
  /** The figure. */
  children: React.ReactNode;
}

/**
 * One figure on the results, labeled in words, as a `dt` and `dd` pair for a `dl`.
 * @param props - The label, its tip, which makes the label the button that opens it, the figure's size and the figure
 * @returns The label quiet over the figure in Chivo Mono
 */
export const ResultStat: React.FC<ResultStatProps> = ({ label, tip, valueClassName = 'mt-0.5 text-figure text-ink', children }) => (
  <div className="flex flex-col">
    <dt className="group text-label text-ink-3">
      {tip ? (
        // The label takes an ink line while its tip is open, and a phone's tap area reaches 44px.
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
