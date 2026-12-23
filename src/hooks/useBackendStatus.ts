import { useEffect, useState } from 'react';
import { apiClient } from '../lib/apiClient';
import type { BackendStatus } from '../types/vision';

export function useBackendStatus(): {
  status: BackendStatus;
  info: string;
  retry: () => void;
} {
  const [state, setState] = useState<{ status: BackendStatus; info: string }>(() =>
    apiClient.getStatus(),
  );

  useEffect(() => {
    return apiClient.subscribe((status, info) => {
      setState({ status, info });
    });
  }, []);

  return {
    ...state,
    retry: () => {
      void apiClient.checkHealth();
    },
  };
}
