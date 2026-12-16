import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { SoundcloudPlayerComponent } from '../soundcloud-player/soundcloud-player.component';
import { YoutubeSetsComponent } from '../youtube-sets/youtube-sets.component';

export interface SoundPad {
  readonly id: string;
  readonly label: string;
  readonly oggUrl: string;
  readonly mp3Url: string;
}

const BAR_COUNT = 32;
const IDLE_BARS = Array.from({ length: BAR_COUNT }, (_, i) =>
  Math.round(8 + (12 * ((i * 5 + 3) % 7)) / 7),
);

@Component({
  selector: 'app-sound-lab',
  imports: [SoundcloudPlayerComponent, YoutubeSetsComponent],
  templateUrl: './sound-lab.component.html',
  styleUrl: './sound-lab.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoundLabComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly pads: readonly SoundPad[] = [
    {
      id: 'base-1',
      label: 'Base 1',
      oggUrl: '/assets/audios/base-1.ogg',
      mp3Url: '/assets/audios/base-1.mp3',
    },
    {
      id: 'base-2',
      label: 'Base 2',
      oggUrl: '/assets/audios/base-2.ogg',
      mp3Url: '/assets/audios/base-2.mp3',
    },
    {
      id: 'base-3',
      label: 'Base 3',
      oggUrl: '/assets/audios/base-3.ogg',
      mp3Url: '/assets/audios/base-3.mp3',
    },
    {
      id: 'base-4',
      label: 'Base 4',
      oggUrl: '/assets/audios/base-4.ogg',
      mp3Url: '/assets/audios/base-4.mp3',
    },
  ];

  readonly active = signal<ReadonlySet<string>>(new Set());
  readonly loading = signal<ReadonlySet<string>>(new Set());
  readonly volume = signal<number>(0.7);
  readonly volumePercent = computed(() => Math.round(this.volume() * 100));
  readonly isPlaying = computed(() => this.active().size > 0);
  readonly barHeights = signal<readonly number[]>(IDLE_BARS);

  private context?: AudioContext;
  private gainNode?: GainNode;
  private analyser?: AnalyserNode;
  private freqData?: Uint8Array<ArrayBuffer>;
  private rafId?: number;
  private lastRandomId?: string;

  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly sources = new Map<string, AudioBufferSourceNode>();
  private readonly pending = new Set<string>();

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopAll();
      if (this.context && this.context.state !== 'closed') {
        void this.context.close();
      }
    });
  }

  async toggle(padId: string): Promise<void> {
    if (this.active().has(padId) || this.pending.has(padId)) {
      this.stop(padId);
      return;
    }

    const pad = this.pads.find((item) => item.id === padId);
    if (!pad) {
      return;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.gainNode) {
      return;
    }

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.pending.add(padId);
    this.setFlag(this.loading, padId, true);

    try {
      const buffer = await this.loadBuffer(pad, ctx);
      if (!this.pending.has(padId)) {
        return;
      }

      this.pending.delete(padId);
      this.setFlag(this.loading, padId, false);
      this.startSource(padId, buffer, ctx, this.gainNode);
    } catch {
      this.pending.delete(padId);
      this.setFlag(this.loading, padId, false);
      this.setFlag(this.active, padId, false);
    }
  }

  stop(padId: string): void {
    this.pending.delete(padId);
    this.setFlag(this.loading, padId, false);

    const source = this.sources.get(padId);
    if (source) {
      try {
        source.stop();
      } catch {
        // Ignore if already stopped
      }
      source.disconnect();
      this.sources.delete(padId);
    }

    this.setFlag(this.active, padId, false);

    if (this.active().size === 0) {
      this.stopMeter();
    }
  }

  stopAll(): void {
    this.pending.clear();
    this.loading.set(new Set());

    for (const source of this.sources.values()) {
      try {
        source.stop();
      } catch {
        // Ignore if already stopped
      }
      source.disconnect();
    }

    this.sources.clear();
    this.active.set(new Set());
    this.stopMeter();
  }

  playRandom(): void {
    const candidates = this.pads.filter((pad) => pad.id !== this.lastRandomId);
    const pool = candidates.length > 0 ? candidates : this.pads;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    this.stopAll();
    this.lastRandomId = chosen.id;
    void this.toggle(chosen.id);
  }

  setVolume(value: number): void {
    const clamped = Math.min(1, Math.max(0, value));
    this.volume.set(clamped);

    if (this.gainNode) {
      this.gainNode.gain.value = clamped;
    }
  }

  onVolumeInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    if (!target) {
      return;
    }
    this.setVolume(Number(target.value));
  }

  private ensureAudioGraph(): AudioContext | null {
    if (this.context) {
      return this.context;
    }

    if (typeof AudioContext === 'undefined') {
      return null;
    }

    try {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = this.volume();

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;

      gain.connect(analyser);
      analyser.connect(ctx.destination);

      this.context = ctx;
      this.gainNode = gain;
      this.analyser = analyser;
      this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      return ctx;
    } catch {
      return null;
    }
  }

  private async loadBuffer(pad: SoundPad, ctx: AudioContext): Promise<AudioBuffer> {
    const cached = this.buffers.get(pad.id);
    if (cached) {
      return cached;
    }

    const preferOgg =
      typeof Audio !== 'undefined' &&
      new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
    const urls = preferOgg ? [pad.oggUrl, pad.mp3Url] : [pad.mp3Url, pad.oggUrl];

    let lastError: unknown;
    for (const url of urls) {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        this.buffers.set(pad.id, audioBuffer);
        return audioBuffer;
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError ?? new Error(`Failed to load audio for ${pad.id}`);
  }

  private startSource(
    padId: string,
    buffer: AudioBuffer,
    ctx: AudioContext,
    gainNode: GainNode,
  ): void {
    const existing = this.sources.get(padId);
    if (existing) {
      try {
        existing.stop();
      } catch {
        // Ignore if already stopped
      }
      existing.disconnect();
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gainNode);
    source.start(0);

    this.sources.set(padId, source);
    this.setFlag(this.active, padId, true);
    this.startMeter();
  }

  private startMeter(): void {
    if (this.rafId !== undefined || !this.analyser || !this.freqData) {
      return;
    }

    const tick = () => {
      if (!this.analyser || !this.freqData || this.active().size === 0) {
        this.stopMeter();
        return;
      }

      this.analyser.getByteFrequencyData(this.freqData);
      const next = new Array<number>(BAR_COUNT);
      for (let i = 0; i < BAR_COUNT; i++) {
        const value = this.freqData[i] ?? 0;
        next[i] = Math.round(6 + (value / 255) * 34);
      }
      this.barHeights.set(next);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stopMeter(): void {
    if (this.rafId !== undefined) {
      cancelAnimationFrame(this.rafId);
      this.rafId = undefined;
    }
    this.barHeights.set(IDLE_BARS);
  }

  private setFlag(
    target: { (): ReadonlySet<string>; set(value: ReadonlySet<string>): void },
    id: string,
    enabled: boolean,
  ): void {
    const next = new Set(target());
    if (enabled) {
      next.add(id);
    } else {
      next.delete(id);
    }
    target.set(next);
  }
}
