import React from 'react';
import { useShallow } from 'zustand/react/shallow';

import { usePlayer } from '../../store/player';

/**
 * What the account holds, as reassurance that it's saved: cats, kibble and tests.
 * @returns The counts, each a label over its figure
 */
export const AccountCounts: React.FC = () => {
  const { cats, kibble, tests } = usePlayer(useShallow((state) => ({ cats: state.cats.length, kibble: state.kibble, tests: state.testCount })));
  const counts = [
    { label: 'cats', value: cats },
    { label: 'kibble', value: kibble },
    { label: 'tests', value: tests },
  ];

  return (
    <dl className="mb-2.5 mt-1.5 flex flex-wrap gap-x-10 gap-y-2">
      {counts.map(({ label, value }) => (
        <div key={label} className="flex flex-col">
          <dt className="text-label text-ink-3">{label}</dt>
          <dd className="mt-0.5 font-mono text-count">{value}</dd>
        </div>
      ))}
    </dl>
  );
};
