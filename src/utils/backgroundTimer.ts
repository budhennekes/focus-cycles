import type { SessionMode } from '../types/cycles';
import { formatSignedMMSS } from './cyclesEngine';

export interface BackgroundTicker {
  stop: () => void;
}

/**
 * Background-resilient ticker using an inline Blob Web Worker so countdown
 * ticks, 00:00 chimes, tray clock, and notifications stay accurate even when
 * the window is minimized or hidden behind other apps.
 */
export function startBackgroundTicker(
  onTick: (nowMs: number) => void,
  intervalMs = 250
): BackgroundTicker {
  if (typeof window === 'undefined') {
    return { stop: () => {} };
  }

  let worker: Worker | null = null;
  let workerUrl: string | null = null;
  let fallbackId: number | null = null;

  try {
    if (
      typeof Worker !== 'undefined' &&
      typeof Blob !== 'undefined' &&
      typeof URL !== 'undefined'
    ) {
      const code = `
        let timer = setInterval(() => {
          postMessage(Date.now());
        }, ${Math.max(100, Math.round(intervalMs))});
        onmessage = (e) => {
          if (e.data === 'stop') {
            clearInterval(timer);
            close();
          }
        };
      `;
      const blob = new Blob([code], { type: 'application/javascript' });
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = (evt: MessageEvent<number>) => {
        onTick(typeof evt.data === 'number' ? evt.data : Date.now());
      };
      worker.onerror = () => {
        if (fallbackId === null) {
          fallbackId = window.setInterval(() => onTick(Date.now()), intervalMs);
        }
      };
    } else {
      fallbackId = window.setInterval(() => onTick(Date.now()), intervalMs);
    }
  } catch {
    fallbackId = window.setInterval(() => onTick(Date.now()), intervalMs);
  }

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      onTick(Date.now());
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);

  return {
    stop() {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (worker) {
        try {
          worker.postMessage('stop');
          worker.terminate();
        } catch {
          // ignore
        }
        worker = null;
      }
      if (workerUrl) {
        try {
          URL.revokeObjectURL(workerUrl);
        } catch {
          // ignore
        }
        workerUrl = null;
      }
      if (fallbackId !== null) {
        window.clearInterval(fallbackId);
        fallbackId = null;
      }
    },
  };
}

export function formatTrayStatus(params: {
  running: boolean;
  mode: SessionMode;
  signedRemainingMs: number;
  cycleNum: number;
  totalCycles: number;
}): string {
  const { running, mode, signedRemainingMs, cycleNum, totalCycles } = params;
  if (mode === 'complete') return '✓';
  if (mode === 'plan') return '';
  const clock = formatSignedMMSS(signedRemainingMs);
  if (mode === 'review') {
    if (!running && signedRemainingMs <= 0) return 'Break done';
    return running ? `Break ${clock}` : 'Review';
  }
  if (mode === 'sprint') {
    if (signedRemainingMs <= 0) return `Done ${clock}`;
    return running ? `${clock} C${cycleNum}/${totalCycles}` : `⏸ ${clock}`;
  }
  return '';
}

export function formatWindowTitle(params: {
  running: boolean;
  mode: SessionMode;
  signedRemainingMs: number;
  cycleNum: number;
  totalCycles: number;
}): string {
  const tray = formatTrayStatus(params);
  return tray ? `${tray} · Focus Cycles` : 'Focus Cycles';
}
