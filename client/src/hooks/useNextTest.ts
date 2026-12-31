import { useNavigate } from 'react-router';

import { useTestOptions } from '../store/test';

export function useNextTest(): () => void {
  const endRematch = useTestOptions((state) => state.endRematch);
  const navigate = useNavigate();

  return () => {
    endRematch();
    navigate('/');
  };
}
