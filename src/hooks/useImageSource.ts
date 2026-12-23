import { useCallback, useEffect, useRef, useState } from 'react';
import type { ImageSourceKind, RgbaImage } from '../types/vision';
import { captureVideoFrame, loadImageFile } from '../lib/imageUtils';
import { getSampleImage, SAMPLE_IMAGES } from '../lib/sampleImages';

export interface ImageSourceState {
  sourceKind: ImageSourceKind;
  sampleId: string;
  image: RgbaImage;
  label: string;
  scaleNote: string | null;
  error: string | null;
  webcamActive: boolean;
  webcamLoading: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  selectSample: (id: string) => void;
  uploadFile: (file: File) => Promise<void>;
  startWebcam: () => Promise<void>;
  stopWebcam: () => void;
  clearError: () => void;
}

export function useImageSource(active: boolean, initialSampleId = 'studio'): ImageSourceState {
  const [sourceKind, setSourceKind] = useState<ImageSourceKind>('sample');
  const [sampleId, setSampleId] = useState<string>(initialSampleId);
  const [image, setImage] = useState<RgbaImage>(() => getSampleImage(initialSampleId));
  const [label, setLabel] = useState<string>(
    () => SAMPLE_IMAGES.find((s) => s.id === initialSampleId)?.label ?? 'Studio Shapes',
  );
  const [scaleNote, setScaleNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamLoading, setWebcamLoading] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastCaptureRef = useRef<number>(0);

  const stopWebcam = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setWebcamActive(false);
    setWebcamLoading(false);
  }, []);

  // Automatically stop webcam when leaving the Lab or unmounting
  useEffect(() => {
    if (!active && (streamRef.current || webcamActive)) {
      stopWebcam();
    }
  }, [active, webcamActive, stopWebcam]);

  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, [stopWebcam]);

  // Pump webcam frames at ~15 fps into the processing pipeline (latest-wins worker drops stale ones)
  useEffect(() => {
    if (!webcamActive || !active) return;

    const tick = (ts: number) => {
      if (ts - lastCaptureRef.current >= 66) {
        const video = videoRef.current;
        if (video && video.readyState >= 2) {
          const frame = captureVideoFrame(video, 640);
          if (frame) {
            setImage(frame);
            lastCaptureRef.current = ts;
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [webcamActive, active]);

  const selectSample = useCallback(
    (id: string) => {
      stopWebcam();
      setError(null);
      setScaleNote(null);
      setSourceKind('sample');
      setSampleId(id);
      setImage(getSampleImage(id));
      const meta = SAMPLE_IMAGES.find((s) => s.id === id);
      setLabel(meta?.label ?? id);
    },
    [stopWebcam],
  );

  const uploadFile = useCallback(
    async (file: File) => {
      setError(null);
      try {
        const result = await loadImageFile(file);
        stopWebcam();
        setSourceKind('upload');
        setImage(result.image);
        setLabel(file.name);
        setScaleNote(
          result.wasScaled
            ? `Downscaled from ${result.originalWidth}×${result.originalHeight} to ${result.image.width}×${result.image.height}`
            : null,
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load image file.');
      }
    },
    [stopWebcam],
  );

  const startWebcam = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera access is not supported in this browser or context (requires HTTPS or localhost).');
      return;
    }

    stopWebcam();
    setWebcamLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setSourceKind('webcam');
      setLabel('Live Webcam (local only)');
      setScaleNote(null);
      setWebcamActive(true);
    } catch (err) {
      const domName = err instanceof DOMException ? err.name : '';
      if (domName === 'NotAllowedError' || domName === 'PermissionDeniedError') {
        setError(
          'Camera permission was denied. Allow camera access in your browser site settings, or choose a sample/upload instead.',
        );
      } else if (domName === 'NotFoundError' || domName === 'DevicesNotFoundError') {
        setError('No camera device was detected on this machine.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not start webcam.');
      }
      stopWebcam();
    } finally {
      setWebcamLoading(false);
    }
  }, [stopWebcam]);

  return {
    sourceKind,
    sampleId,
    image,
    label,
    scaleNote,
    error,
    webcamActive,
    webcamLoading,
    videoRef,
    selectSample,
    uploadFile,
    startWebcam,
    stopWebcam,
    clearError: () => setError(null),
  };
}
