import type { SoundPreset } from '../types/cycles';

export interface SoundPresetInfo {
  id: SoundPreset;
  label: string;
  note: string;
}

export const SOUND_PRESETS: SoundPresetInfo[] = [
  { id: 'off', label: 'Off', note: 'Silence' },
  { id: 'rain', label: 'Broad Rain', note: 'Steady rainfall' },
  { id: 'ambient', label: 'Still Air', note: 'Soft ambient keys' },
  { id: 'warm', label: 'Brown Noise', note: 'Deep low-pass wash' },
  { id: 'lofi', label: 'Lofi', note: 'Warm triad bed' },
];

export function nextSoundPreset(current: SoundPreset): SoundPreset {
  const idx = SOUND_PRESETS.findIndex((p) => p.id === current);
  return SOUND_PRESETS[(idx + 1) % SOUND_PRESETS.length].id;
}

export function getSoundLabel(preset: SoundPreset): string {
  return SOUND_PRESETS.find((p) => p.id === preset)?.label ?? 'Off';
}

const AUDIO_FILE_MAP: Partial<Record<SoundPreset, string>> = {
  rain: './assets/audio/rain.opus',
  ambient: './assets/audio/ambient.opus',
};

const CHIME_FILE = './assets/audio/chime.opus';

interface LoopBuildOptions {
  trimStartSec?: number;
  trimEndSec?: number;
  crossfadeSec: number;
  levelEnvelope?: boolean;
  targetRms?: number;
}

/**
 * Loads binary audio cleanly over both http(s):// (Web) and file:// (packaged Electron).
 */
function loadArrayBuffer(url: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      if ((xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300)) && xhr.response) {
        resolve(xhr.response as ArrayBuffer);
      } else {
        reject(new Error(`Audio load failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Audio network/file error'));
    xhr.send();
  });
}

/**
 * Builds a sample-accurate, equal-power crossfaded AudioBuffer with zero loop lull,
 * zero gap, and optional smooth loudness leveling so steady beds (like Broad Rain)
 * never swell or dip across the loop seam.
 */
export function buildSeamlessLoopBuffer(
  ctx: AudioContext,
  src: AudioBuffer,
  opts: LoopBuildOptions
): AudioBuffer {
  const sr = src.sampleRate;
  const channels = src.numberOfChannels;
  const trimStart = Math.min(Math.floor((opts.trimStartSec ?? 0) * sr), Math.floor(src.length * 0.25));
  const trimEnd = Math.min(Math.floor((opts.trimEndSec ?? 0) * sr), Math.floor(src.length * 0.25));
  const sliceLen = Math.max(sr * 4, src.length - trimStart - trimEnd);
  const xfade = Math.min(Math.floor(opts.crossfadeSec * sr), Math.floor(sliceLen * 0.35));
  const outLen = Math.max(sr * 2, sliceLen - xfade);

  // Copy trimmed slice into mutable channel arrays
  const slices: Float32Array[] = [];
  for (let ch = 0; ch < channels; ch += 1) {
    const raw = src.getChannelData(ch);
    const copy = new Float32Array(sliceLen);
    copy.set(raw.subarray(trimStart, trimStart + sliceLen));
    slices.push(copy);
  }

  // Optional smooth sliding RMS leveling (removes slow volume ramps/dips inside recordings)
  if (opts.levelEnvelope) {
    const win = Math.max(1, Math.floor(sr * 1.5));
    const step = Math.max(1, Math.floor(sr * 0.25));
    const rmsBins: number[] = [];
    for (let i = 0; i < sliceLen; i += step) {
      const end = Math.min(sliceLen, i + win);
      let sumSq = 0;
      let count = 0;
      for (let ch = 0; ch < channels; ch += 1) {
        const arr = slices[ch];
        for (let j = i; j < end; j += 1) {
          sumSq += arr[j] * arr[j];
        }
        count += end - i;
      }
      rmsBins.push(Math.sqrt(sumSq / Math.max(1, count)));
    }
    const sorted = [...rmsBins].sort((a, b) => a - b);
    const medianRms = sorted[Math.floor(sorted.length / 2)] || 0.01;
    const goalRms = opts.targetRms ?? medianRms;

    const gains = rmsBins.map((r) => {
      if (r < 1e-5) return 1;
      const desired = goalRms / r;
      return Math.max(0.45, Math.min(18, desired));
    });
    const smoothGains = gains.map((_, idx) => {
      const a = gains[Math.max(0, idx - 1)];
      const b = gains[idx];
      const c = gains[Math.min(gains.length - 1, idx + 1)];
      return (a + b + c) / 3;
    });

    for (let ch = 0; ch < channels; ch += 1) {
      const arr = slices[ch];
      for (let i = 0; i < sliceLen; i += 1) {
        const pos = i / step;
        const idx0 = Math.min(smoothGains.length - 1, Math.floor(pos));
        const idx1 = Math.min(smoothGains.length - 1, idx0 + 1);
        const frac = pos - idx0;
        const g = smoothGains[idx0] * (1 - frac) + smoothGains[idx1] * frac;
        arr[i] = Math.max(-0.98, Math.min(0.98, arr[i] * g));
      }
    }
  } else if (opts.targetRms) {
    let sumSq = 0;
    for (let ch = 0; ch < channels; ch += 1) {
      const arr = slices[ch];
      for (let i = 0; i < sliceLen; i += 1) sumSq += arr[i] * arr[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, sliceLen * channels));
    if (rms > 1e-5) {
      const gain = Math.min(12, opts.targetRms / rms);
      for (let ch = 0; ch < channels; ch += 1) {
        const arr = slices[ch];
        for (let i = 0; i < sliceLen; i += 1) {
          arr[i] = Math.max(-0.98, Math.min(0.98, arr[i] * gain));
        }
      }
    }
  }

  const out = ctx.createBuffer(channels, outLen, sr);
  for (let ch = 0; ch < channels; ch += 1) {
    const srcArr = slices[ch];
    const dst = out.getChannelData(ch);

    // Equal-power overlap splice: tail fades out (cos) while head fades in (sin)
    for (let i = 0; i < xfade; i += 1) {
      const t = i / xfade;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      dst[i] = srcArr[i] * fadeIn + srcArr[outLen + i] * fadeOut;
    }
    for (let i = xfade; i < outLen; i += 1) {
      dst[i] = srcArr[i];
    }
  }

  return out;
}

/**
 * 100% offline audio engine combining Hermes CC0 recordings
 * (Broad Rain, Still Air, Soft Chime) with sample-accurate equal-power
 * crossfaded Web Audio loops and continuous overlapping pads (Brown Noise, Lofi).
 */
class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private activePreset: SoundPreset = 'off';
  private volume = 0.65;
  private activeCleanup: (() => void) | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeMasterGain: GainNode | null = null;
  private decodedCache = new Map<SoundPreset, AudioBuffer>();
  private chimeBuffer: AudioBuffer | null = null;
  private playToken = 0;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(percent: number): void {
    const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 65));
    this.volume = clamped / 100;
    if (this.activeAudioEl) {
      this.activeAudioEl.volume = this.volume;
    }
    if (this.activeMasterGain && this.ctx) {
      try {
        this.activeMasterGain.gain.setTargetAtTime(
          Math.max(0.0001, this.volume * 0.9),
          this.ctx.currentTime,
          0.06
        );
      } catch {
        // Ignore
      }
    }
  }

  public tick(): void {
    try {
      const c = this.ensureCtx();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(580, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(190, c.currentTime + 0.016);
      g.gain.setValueAtTime(0.015, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.02);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + 0.024);
    } catch {
      // Ignore autoplay blocks
    }
  }

  public parkTap(): void {
    try {
      const c = this.ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const notes = [
        { freq: 392.0, offset: 0, dur: 0.055, amp: 0.032 }, // G4 soft wood tap
        { freq: 523.25, offset: 0.048, dur: 0.085, amp: 0.026 }, // C5 tucked settle
      ];
      notes.forEach(({ freq, offset, dur, amp }) => {
        const start = now + offset;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, start);
        o.frequency.exponentialRampToValueAtTime(freq * 0.96, start + dur);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(amp, start + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        o.connect(g).connect(c.destination);
        o.start(start);
        o.stop(start + dur + 0.02);
      });
    } catch {
      // Ignore autoplay blocks
    }
  }

  public bellTap(step = 0): void {
    try {
      const c = this.ensureCtx();
      if (!c) return;
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5
      const freq = pentatonic[((step % pentatonic.length) + pentatonic.length) % pentatonic.length];
      const now = c.currentTime;
      const master = Math.max(0.28, Math.min(0.65, this.volume * 0.65));
      [1, 2.01].forEach((mult, idx) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * mult, now);
        const peak = master * (idx === 0 ? 0.16 : 0.04);
        const dur = idx === 0 ? 2.1 : 1.05;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain).connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      });
    } catch {
      // Ignore autoplay blocks
    }
  }

  private duckAmbient(c: AudioContext, holdSeconds = 3.0): void {
    const master = this.activeMasterGain;
    if (!master) return;
    try {
      const now = c.currentTime;
      const base = Math.max(0.0001, this.volume * 0.9);
      const ducked = Math.max(0.0001, base * 0.14);
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.linearRampToValueAtTime(ducked, now + 0.14);
      master.gain.setValueAtTime(ducked, now + holdSeconds);
      master.gain.linearRampToValueAtTime(base, now + holdSeconds + 1.4);
    } catch {
      // Ignore
    }
  }

  public chime(
    enabled: boolean,
    variant: 'sprint' | 'break' | 'reminder' | 'sweep' = 'sprint'
  ): void {
    if (!enabled) return;
    const c = this.ensureCtx();
    if (!c) return;

    // Briefly duck any running ambient bed so the completion bell cuts through immediately
    this.duckAmbient(c, variant === 'reminder' ? 2.0 : variant === 'sweep' ? 3.8 : 3.2);

    // Play clear resonant Web Audio bell cadence immediately (works even when window is minimized)
    this.synthChime(c, variant);

    // Layer the acoustic CC0 chime recording on full sprint/sweep completion for extra warmth & presence
    if (variant === 'sprint' || variant === 'sweep') {
      const playAcoustic = (buf: AudioBuffer) => {
        try {
          const src = c.createBufferSource();
          const gain = c.createGain();
          src.buffer = buf;
          gain.gain.value = Math.max(0.65, Math.min(1.0, this.volume + 0.25));
          src.connect(gain).connect(c.destination);
          src.start(c.currentTime + 0.04);
        } catch {
          // Ignore
        }
      };

      if (this.chimeBuffer) {
        playAcoustic(this.chimeBuffer);
      } else {
        loadArrayBuffer(CHIME_FILE)
          .then((arr) => c.decodeAudioData(arr))
          .then((buf) => {
            this.chimeBuffer = buf;
            playAcoustic(buf);
          })
          .catch(() => {
            // Synthesized bell already played
          });
      }
    }
  }

  private synthChime(
    c: AudioContext,
    variant: 'sprint' | 'break' | 'reminder' | 'sweep' = 'sprint'
  ): void {
    try {
      const now = c.currentTime;
      const masterGain = Math.max(0.55, Math.min(1.0, this.volume + 0.25));

      // Warm singing-bowl bell cadence: unmistakable, pleasant, never harsh
      const sequence: Array<{ freq: number; offset: number; dur: number; amp: number }> =
        variant === 'break'
          ? [
              { freq: 587.33, offset: 0, dur: 1.5, amp: 0.22 }, // D5
              { freq: 880.0, offset: 0.24, dur: 2.1, amp: 0.24 }, // A5
            ]
          : variant === 'reminder'
          ? [
              { freq: 659.25, offset: 0, dur: 1.4, amp: 0.16 }, // E5
              { freq: 523.25, offset: 0.28, dur: 1.8, amp: 0.14 }, // C5
            ]
          : variant === 'sweep'
          ? [
              { freq: 523.25, offset: 0, dur: 2.6, amp: 0.22 }, // C5
              { freq: 659.25, offset: 0.19, dur: 2.7, amp: 0.2 }, // E5
              { freq: 783.99, offset: 0.38, dur: 3.0, amp: 0.22 }, // G5
              { freq: 1174.66, offset: 0.58, dur: 3.4, amp: 0.15 }, // D6 warm add9 shimmer
            ]
          : [
              { freq: 523.25, offset: 0, dur: 2.2, amp: 0.24 }, // C5
              { freq: 659.25, offset: 0.26, dur: 2.3, amp: 0.22 }, // E5
              { freq: 783.99, offset: 0.54, dur: 2.9, amp: 0.26 }, // G5
            ];

      sequence.forEach(({ freq, offset, dur, amp }) => {
        const start = now + offset;
        // Fundamental + soft bell overtone (2x)
        [1, 2].forEach((mult, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * mult, start);
          const peak = amp * masterGain * (idx === 0 ? 1 : 0.24);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(peak, start + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + dur * (idx === 0 ? 1 : 0.55));
          osc.connect(gain).connect(c.destination);
          osc.start(start);
          osc.stop(start + dur + 0.08);
        });
      });
    } catch {
      // Ignore
    }
  }

  private createSeamlessNoiseBuffer(
    c: AudioContext,
    mode: 'brown' | 'pink',
    seconds = 24,
    crossfadeSec = 4
  ): AudioBuffer {
    const rawLen = Math.floor(c.sampleRate * (seconds + crossfadeSec));
    const raw = c.createBuffer(2, rawLen, c.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const d = raw.getChannelData(ch);
      if (mode === 'brown') {
        let last = 0;
        let hpPrevIn = 0;
        let hpPrevOut = 0;
        for (let i = 0; i < rawLen; i += 1) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.02 * w) / 1.02;
          const x = last * 3.0;
          // Gentle DC-blocking high-pass prevents slow drift or loop thumps
          const y = x - hpPrevIn + 0.996 * hpPrevOut;
          hpPrevIn = x;
          hpPrevOut = y;
          d[i] = Math.max(-0.95, Math.min(0.95, y));
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < rawLen; i += 1) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.042;
          b6 = w * 0.115926;
        }
      }
    }
    return buildSeamlessLoopBuffer(c, raw, { crossfadeSec });
  }

  private playDecodedLoopBuffer(c: AudioContext, buffer: AudioBuffer, gainScale = 1): void {
    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, c.currentTime);
    master.gain.linearRampToValueAtTime(
      Math.max(0.0001, this.volume * 0.9 * gainScale),
      c.currentTime + 0.45
    );
    master.connect(c.destination);
    this.activeMasterGain = master;

    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(master);
    src.start(0);

    this.activeCleanup = () => {
      if (this.activeMasterGain === master) this.activeMasterGain = null;
      try {
        master.gain.cancelScheduledValues(c.currentTime);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), c.currentTime);
        master.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.25);
      } catch {
        // Ignore
      }
      window.setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
          master.disconnect();
        } catch {
          // Ignore
        }
      }, 280);
    };
  }

  public setPreset(preset: SoundPreset): void {
    if (this.activePreset === preset) return;
    this.stopCurrent();
    this.activePreset = preset;
    this.playToken += 1;
    const token = this.playToken;
    if (preset === 'off') return;

    // File-backed Hermes CC0 recordings (Broad Rain & Still Air), decoded into
    // sample-accurate equal-power crossfaded Web Audio buffers (zero loop gap/lull).
    const audioFile = AUDIO_FILE_MAP[preset];
    if (audioFile) {
      const c = this.ensureCtx();
      if (c) {
        const cached = this.decodedCache.get(preset);
        if (cached) {
          this.playDecodedLoopBuffer(c, cached, 1);
          return;
        }

        const loopOpts: LoopBuildOptions =
          preset === 'rain'
            ? {
                // Skip the 0-4.5s quiet fade-in and trailing fade-out in rain.opus,
                // level loudness evenly across the loop, and overlap-crossfade 4.5s.
                trimStartSec: 4.5,
                trimEndSec: 2.5,
                crossfadeSec: 4.5,
                levelEnvelope: true,
                targetRms: 0.042,
              }
            : {
                // Trim edges and apply a 6s equal-power overlap so Still Air never gaps.
                trimStartSec: 1.5,
                trimEndSec: 1.5,
                crossfadeSec: 6.0,
              };

        loadArrayBuffer(audioFile)
          .then((arr) => c.decodeAudioData(arr))
          .then((decoded) => {
            const seamless = buildSeamlessLoopBuffer(c, decoded, loopOpts);
            this.decodedCache.set(preset, seamless);
            if (this.playToken !== token || this.activePreset !== preset) return;
            this.playDecodedLoopBuffer(c, seamless, 1);
          })
          .catch(() => {
            if (this.playToken !== token || this.activePreset !== preset) return;
            this.startHtmlFallback(audioFile, preset);
          });
        return;
      }
    }

    this.startSynth(preset);
  }

  private startHtmlFallback(audioFile: string, preset: SoundPreset): void {
    if (typeof Audio === 'undefined') {
      this.startSynth(preset);
      return;
    }
    try {
      const el = new Audio(audioFile);
      el.loop = true;
      el.volume = this.volume;
      this.activeAudioEl = el;
      el.play().catch(() => {
        if (preset === 'rain') this.startSynth('rain');
      });
      this.activeCleanup = () => {
        try {
          el.pause();
          el.currentTime = 0;
        } catch {
          // Ignore
        }
        if (this.activeAudioEl === el) this.activeAudioEl = null;
      };
    } catch {
      this.startSynth(preset);
    }
  }

  private startSynth(preset: SoundPreset): void {
    const c = this.ensureCtx();
    if (!c) return;

    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, c.currentTime);
    master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.9), c.currentTime + 0.45);
    master.connect(c.destination);
    this.activeMasterGain = master;

    const stopNodes: Array<{ stop: () => void }> = [];
    let intervalId: number | null = null;

    if (preset === 'warm') {
      const cached =
        this.decodedCache.get('warm') ?? this.createSeamlessNoiseBuffer(c, 'brown', 28, 4.5);
      this.decodedCache.set('warm', cached);
      const src = c.createBufferSource();
      src.buffer = cached;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 250;
      const g = c.createGain();
      g.gain.value = 0.22;
      src.connect(filter).connect(g).connect(master);
      src.start();
      stopNodes.push(src);
    } else if (preset === 'rain') {
      const src = c.createBufferSource();
      src.buffer = this.createSeamlessNoiseBuffer(c, 'pink', 24, 4);
      src.loop = true;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 720;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3100;
      const g = c.createGain();
      g.gain.value = 0.18;
      src.connect(hp).connect(lp).connect(g).connect(master);
      src.start();
      stopNodes.push(src);
    } else if (preset === 'lofi' || preset === 'ambient') {
      // Seamless 22s vinyl-warmth bed (zero loop seam)
      const dust = c.createBufferSource();
      dust.buffer = this.createSeamlessNoiseBuffer(c, 'pink', 22, 4);
      dust.loop = true;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 980;
      const dg = c.createGain();
      dg.gain.value = 0.048;
      dust.connect(lp).connect(dg).connect(master);
      dust.start();
      stopNodes.push(dust);

      // Continuous subtle warm sub-drone so transitions never feel empty
      const drone = c.createOscillator();
      const droneFilter = c.createBiquadFilter();
      const droneGain = c.createGain();
      drone.type = 'sine';
      drone.frequency.value = 110;
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 220;
      droneGain.gain.value = 0.018;
      drone.connect(droneFilter).connect(droneGain).connect(master);
      drone.start();
      stopNodes.push(drone);

      // Lush 6-chord progression with 2.8s overlapping crossfade (zero silence/lull)
      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
        [164.81, 196.0, 246.94, 329.63], // Em7
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [164.81, 220.0, 261.63, 392.0], // Am7/E
      ];
      let step = 0;
      const playChord = () => {
        if (!this.ctx || (this.activePreset !== 'lofi' && this.activePreset !== 'ambient')) return;
        const now = this.ctx.currentTime;
        const notes = chords[step % chords.length];
        step += 1;
        notes.forEach((freq) => {
          const osc = this.ctx!.createOscillator();
          const filter = this.ctx!.createBiquadFilter();
          const gain = this.ctx!.createGain();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          filter.type = 'lowpass';
          filter.frequency.value = 540;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.016, now + 1.8);
          gain.gain.setValueAtTime(0.016, now + 5.2);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 7.8);
          osc.connect(filter).connect(gain).connect(master);
          osc.start(now);
          osc.stop(now + 7.9);
        });
      };
      playChord();
      intervalId = window.setInterval(playChord, 5000);
    }

    this.activeCleanup = () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      if (this.activeMasterGain === master) this.activeMasterGain = null;
      try {
        master.gain.cancelScheduledValues(c.currentTime);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), c.currentTime);
        master.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.25);
      } catch {
        // Ignore
      }
      window.setTimeout(() => {
        stopNodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            // Ignore
          }
        });
        try {
          master.disconnect();
        } catch {
          // Ignore
        }
      }, 280);
    };
  }

  private stopCurrent(): void {
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
  }

  public dispose(): void {
    this.stopCurrent();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const focusAudio = new FocusAudioEngine();
