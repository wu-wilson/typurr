import React from 'react';

import { useTestOptions } from '../../store/test';

export const EndPractice: React.FC = () => {
  const endPractice = useTestOptions((state) => state.endPractice);

  return (
    <button type="button" onClick={endPractice} className="lnk tap relative">
      Back to normal tests
    </button>
  );
};
