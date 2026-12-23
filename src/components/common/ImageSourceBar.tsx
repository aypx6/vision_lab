import React, { useRef } from 'react';
import { AlertCircle, Camera, CameraOff, Loader2, Upload, X } from 'lucide-react';
import type { ImageSourceState } from '../../hooks/useImageSource';
import { SAMPLE_IMAGES } from '../../lib/sampleImages';

interface ImageSourceBarProps {
  source: ImageSourceState;
  elapsedMs?: number | null;
  processing?: boolean;
}

export function ImageSourceBar({ source, elapsedMs, processing }: ImageSourceBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void source.uploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-ink-muted">Source</span>
          {SAMPLE_IMAGES.map((sample) => {
            const active = source.sourceKind === 'sample' && source.sampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => source.selectSample(sample.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-accent/50 bg-accent-soft text-ink'
                    : 'border-border bg-elevated text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                {sample.label}
              </button>
            );
          })}

          <div className="mx-1 hidden h-4 w-px bg-border sm:block" aria-hidden="true" />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/bmp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Upload an image file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              source.sourceKind === 'upload'
                ? 'border-accent/50 bg-accent-soft text-ink'
                : 'border-border bg-elevated text-ink-secondary hover:border-border-strong hover:text-ink'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload
          </button>

          {source.webcamActive ? (
            <button
              type="button"
              onClick={source.stopWebcam}
              className="inline-flex items-center gap-1.5 rounded-md border border-danger/50 bg-danger/15 px-2.5 py-1 text-xs font-medium text-red-200 hover:bg-danger/25"
            >
              <CameraOff className="h-3.5 w-3.5" />
              Stop camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void source.startWebcam()}
              disabled={source.webcamLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-border-strong hover:text-ink disabled:opacity-60"
            >
              {source.webcamLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              Webcam
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-ink-muted">
          <span className="font-mono tabular-nums">
            {source.image.width}×{source.image.height}
          </span>
          {processing ? (
            <span className="inline-flex items-center gap-1 text-accent">
              <Loader2 className="h-3 w-3 animate-spin" />
              Running…
            </span>
          ) : elapsedMs !== null && elapsedMs !== undefined ? (
            <span
              className={`font-mono tabular-nums ${
                elapsedMs < 100 ? 'text-ok' : 'text-warn'
              }`}
              title="FastAPI OpenCV server processing time for latest frame"
            >
              {elapsedMs.toFixed(1)} ms
            </span>
          ) : null}
        </div>
      </div>

      {/* Hidden video element kept mounted for webcam capture */}
      <video
        ref={source.videoRef}
        playsInline
        muted
        className="hidden"
        aria-hidden="true"
      />

      {source.scaleNote && (
        <div className="text-[11px] text-ink-muted">{source.scaleNote} (long side capped at 1280 px).</div>
      )}

      {source.error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
            <span>{source.error}</span>
          </div>
          <button
            type="button"
            onClick={source.clearError}
            className="rounded p-0.5 text-red-200/70 hover:text-red-100"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
