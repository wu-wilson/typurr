import React from 'react';

import { SearchField } from '../common/SearchField';
import { Tabs } from '../common/Tabs';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useCafeView } from '../../hooks/useCafeView';

import type { CafeFilter } from '../../hooks/useCafeView';

interface CafeControlsProps {
  counts: Record<CafeFilter, number>;
}

export const CafeControls: React.FC<CafeControlsProps> = ({ counts }) => {
  const phone = useBreakpoint() === 'phone';
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const setSearch = useCafeView((state) => state.setSearch);
  const setFilter = useCafeView((state) => state.setFilter);
  const field = <SearchField value={search} onChange={setSearch} placeholder="Search your cats" />;
  const tabs = (
    <Tabs<CafeFilter>
      label="Show"
      value={filter}
      onChange={setFilter}
      options={[
        { value: 'all', label: 'All', count: counts.all },
        { value: 'out', label: 'Out', count: counts.out },
        { value: 'notMet', label: 'Locked', count: counts.notMet },
      ]}
    />
  );

  return phone ? (
    <div className="flex flex-col gap-1">
      {field}
      {tabs}
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-x-[34px] gap-y-2">
      {tabs}
      {field}
    </div>
  );
};
