import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../lib/apiClient';
import type { ApiOpPayload, BackendStatus, RgbaImage } from '../types/vision';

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

export interface PreviewResult {
  output: RgbaImage | null;
  elapsedMs: number | null;
  meta: Record<string, unknown> | null;
  processing: boolean;
  error: string | null;
}

/**
 * Dispatches image processing jobs to the FastAPI backend with latest-wins frame dropping.
 * Silently ignores aborted/dropped stale frames so the UI never flickers with errors.
 */
export function useProcessedPreview(
  image: RgbaImage | null,
  payload: ApiOpPayload | null,
  depsKey: string,
): PreviewResult {
  const [output, setOutput] = useState<RgbaImage | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [meta, setMeta] = useState<Record<string, unknown> | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestReqRef = useRef(0);

  useEffect(() => {
    if (!image || !payload) {
      setOutput(null);
      setElapsedMs(null);
      setMeta(null);
      setProcessing(false);
      setError(null);
      return;
    }

    const reqToken = ++latestReqRef.current;
    setProcessing(true);
    setError(null);

    apiClient
      .process(image, payload)
      .then((res) => {
        if (latestReqRef.current !== reqToken) return;
        setOutput(res.image);
        setElapsedMs(res.elapsedMs);
        setMeta(res.meta);
        setProcessing(false);
      })
      .catch((err: unknown) => {
        if (latestReqRef.current !== reqToken) return;
        if (err instanceof Error && err.message === 'DROPPED_STALE_FRAME') return;
        setError(err instanceof Error ? err.message : 'Processing failed.');
        setProcessing(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, depsKey]);

  return { output, elapsedMs, meta, processing, error };
}
