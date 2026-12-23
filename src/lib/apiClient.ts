import type { ApiOpPayload, BackendHealth, BackendStatus, RgbaImage } from '../types/vision';

export interface ProcessResult {
  image: RgbaImage;
  elapsedMs: number;
  meta: Record<string, unknown> | null;
}

type StatusListener = (status: BackendStatus, info: string) => void;

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

/**
 * HTTP client for the FastAPI + OpenCV backend.
 * Uses a latest-wins policy: starting a new processing request cancels any superseded
 * queued/in-flight request with AbortController so stale frames are dropped.
 */
class VisionApiClient {
  private status: BackendStatus = 'loading';
  private info = '';
  private listeners = new Set<StatusListener>();
  private healthChecked = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private activeAbort: AbortController | null = null;
  private queued: {
    image: RgbaImage;
    payload: ApiOpPayload;
    resolve: (res: ProcessResult) => void;
    reject: (err: Error) => void;
  } | null = null;
  private inFlight = false;

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.status, this.info);
    }
  }

  private scheduleRetry(): void {
    if (this.retryTimer !== null) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.listeners.size > 0 && this.status !== 'ready') {
        void this.checkHealth();
      }
    }, 3000);
  }

  async checkHealth(): Promise<void> {
    try {
      const res = await fetch(`${API_BASE}/api/health`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`FastAPI health check failed (${res.status}).`);
      }
      const data = (await res.json()) as BackendHealth;
      this.status = 'ready';
      this.info = data.version || 'ready';
      this.healthChecked = true;
      this.emit();
      this.flushQueue();
    } catch (err) {
      this.status = 'error';
      this.info =
        err instanceof Error
          ? err.message
          : 'Cannot reach FastAPI backend on port 8000.';
      this.healthChecked = true;
      this.emit();
      this.scheduleRetry();
    }
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.info);
    if (!this.healthChecked) {
      void this.checkHealth();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.retryTimer !== null) {
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
    };
  }

  getStatus(): { status: BackendStatus; info: string } {
    return { status: this.status, info: this.info };
  }

  private flushQueue(): void {
    if (this.inFlight || !this.queued) return;
    const job = this.queued;
    this.queued = null;
    this.inFlight = true;

    const controller = new AbortController();
    this.activeAbort = controller;
    const started = performance.now();

    const copy = new Uint8ClampedArray(job.image.data);
    const form = new FormData();
    form.append('file', new Blob([copy], { type: 'application/octet-stream' }), 'frame.rgba');
    form.append('payload', JSON.stringify(job.payload));
    form.append('input_format', 'rgba');
    form.append('output_format', 'rgba');
    form.append('width', String(job.image.width));
    form.append('height', String(job.image.height));

    fetch(`${API_BASE}/api/process`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          let detail = `Backend error (${res.status})`;
          try {
            const errJson = (await res.json()) as { detail?: string };
            if (errJson.detail) detail = errJson.detail;
          } catch {
            // Keep HTTP status fallback
          }
          throw new Error(detail);
        }
        const width = Number(res.headers.get('X-Image-Width') ?? job.image.width);
        const height = Number(res.headers.get('X-Image-Height') ?? job.image.height);
        const buf = await res.arrayBuffer();
        const serverMs = Number(res.headers.get('X-Elapsed-Ms'));
        const elapsedMs = Number.isFinite(serverMs) ? serverMs : performance.now() - started;
        let meta: Record<string, unknown> | null = null;
        const metaHeader = res.headers.get('X-Meta-Json');
        if (metaHeader) {
          try {
            meta = JSON.parse(metaHeader) as Record<string, unknown>;
          } catch {
            meta = null;
          }
        }

        if (this.status !== 'ready') {
          this.status = 'ready';
          this.emit();
        }
        job.resolve({
          image: { width, height, data: new Uint8ClampedArray(buf) },
          elapsedMs,
          meta,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          job.reject(new Error('DROPPED_STALE_FRAME'));
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Failed to reach FastAPI backend.';
        this.status = 'error';
        this.info = message;
        this.emit();
        this.scheduleRetry();
        job.reject(new Error(message));
      })
      .finally(() => {
        if (this.activeAbort === controller) {
          this.activeAbort = null;
        }
        this.inFlight = false;
        this.flushQueue();
      });
  }

  /**
   * Send an operation to FastAPI. Any waiting queued frame is dropped immediately,
   * and any in-flight request is aborted so the preview always tracks the latest controls.
   */
  process(
    image: RgbaImage,
    payload: ApiOpPayload,
    options?: { cancelInFlight?: boolean },
  ): Promise<ProcessResult> {
    const cancelInFlight = options?.cancelInFlight ?? true;
    return new Promise<ProcessResult>((resolve, reject) => {
      if (this.queued) {
        this.queued.reject(new Error('DROPPED_STALE_FRAME'));
      }
      if (cancelInFlight && this.activeAbort) {
        this.activeAbort.abort();
      }
      this.queued = { image, payload, resolve, reject };
      this.flushQueue();
    });
  }
}

export const apiClient = new VisionApiClient();
