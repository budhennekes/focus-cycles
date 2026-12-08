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

/**
 * 100% offline audio engine combining Hermes CC0 recordings
 * (Broad Rain, Still Air, Soft Chime) with smooth Web Audio synthesis
 * (Brown Noise, Lofi) and smooth volume control.
 */
class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private activePreset: SoundPreset = 'off';
  private volume = 0.65;
  private activeCleanup: (() => void) | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeMasterGain: GainNode | null = null;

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

  public chime(enabled: boolean): void {
    if (!enabled) return;
    // Prefer the bundled Hermes CC0 two-note Soft Chime recording
    if (typeof Audio !== 'undefined') {
      try {
        const el = new Audio(CHIME_FILE);
        el.volume = Math.max(0.25, Math.min(1, this.volume + 0.15));
        el.play().catch(() => {
          this.synthChime();
        });
        return;
      } catch {
        // Fall back to Web Audio chime
      }
    }
    this.synthChime();
  }

  private synthChime(): void {
    try {
      const c = this.ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      [528, 792].forEach((freq, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.095 : 0.032, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        o.connect(g).connect(c.destination);
        o.start(now);
        o.stop(now + 2.5);
      });
    } catch {
      // Ignore
    }
  }

  private createNoiseBuffer(c: AudioContext, mode: 'brown' | 'pink', seconds = 5): AudioBuffer {
    const len = c.sampleRate * seconds;
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const d = buf.getChannelData(ch);
      if (mode === 'brown') {
        let last = 0;
        for (let i = 0; i < len; i += 1) {
          const w = Math.random() * 2 - 1;
          d[i] = (last + 0.02 * w) / 1.02;
          last = d[i];
          d[i] *= 2.8;
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i += 1) {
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
    return buf;
  }

  public setPreset(preset: SoundPreset): void {
    if (this.activePreset === preset) return;
    this.stopCurrent();
    this.activePreset = preset;
    if (preset === 'off') return;

    // File-backed Hermes CC0 recordings (Broad Rain & Still Air)
    const audioFile = AUDIO_FILE_MAP[preset];
    if (audioFile && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(audioFile);
        el.loop = true;
        el.volume = 0;
        this.activeAudioEl = el;
        let fadeInterval: number | null = null;

        el.play()
          .then(() => {
            const target = this.volume;
            const steps = 10;
            let step = 0;
            fadeInterval = window.setInterval(() => {
              step += 1;
              if (!this.activeAudioEl || this.activeAudioEl !== el) {
                if (fadeInterval !== null) window.clearInterval(fadeInterval);
                return;
              }
              el.volume = Math.min(target, (target * step) / steps);
              if (step >= steps && fadeInterval !== null) {
                window.clearInterval(fadeInterval);
                fadeInterval = null;
              }
            }, 35);
          })
          .catch(() => {
            // Fall back to synthesized rain if file playback is blocked
            if (preset === 'rain') {
              this.startSynth('rain');
            }
          });

        this.activeCleanup = () => {
          if (fadeInterval !== null) window.clearInterval(fadeInterval);
          try {
            el.pause();
            el.currentTime = 0;
          } catch {
            // Ignore
          }
          if (this.activeAudioEl === el) this.activeAudioEl = null;
        };
        return;
      } catch {
        // Fall through to synth
      }
    }

    this.startSynth(preset);
  }

  private startSynth(preset: SoundPreset): void {
    const c = this.ensureCtx();
    if (!c) return;

    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, c.currentTime);
    master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.9), c.currentTime + 0.4);
    master.connect(c.destination);
    this.activeMasterGain = master;

    const stopNodes: Array<{ stop: () => void }> = [];
    let intervalId: number | null = null;

    if (preset === 'warm') {
      const src = c.createBufferSource();
      src.buffer = this.createNoiseBuffer(c, 'brown', 5);
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      const g = c.createGain();
      g.gain.value = 0.16;
      src.connect(filter).connect(g).connect(master);
      src.start();
      stopNodes.push(src);
    } else if (preset === 'rain') {
      const src = c.createBufferSource();
      src.buffer = this.createNoiseBuffer(c, 'pink', 5);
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
      const dust = c.createBufferSource();
      dust.buffer = this.createNoiseBuffer(c, 'pink', 4);
      dust.loop = true;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1050;
      const dg = c.createGain();
      dg.gain.value = 0.045;
      dust.connect(lp).connect(dg).connect(master);
      dust.start();
      stopNodes.push(dust);

      const chords = [
        [220, 261.63, 329.63, 392.0],
        [174.61, 220, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
        [164.81, 196.0, 246.94, 293.66],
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
          filter.frequency.value = 620;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.018, now + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
          osc.connect(filter).connect(gain).connect(master);
          osc.start(now);
          osc.stop(now + 3.7);
        });
      };
      playChord();
      intervalId = window.setInterval(playChord, 3800);
    }

    this.activeCleanup = () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      if (this.activeMasterGain === master) this.activeMasterGain = null;
      try {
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
