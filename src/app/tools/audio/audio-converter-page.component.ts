import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { ToolShellComponent } from '../shared/tool-shell/tool-shell.component';
import { downloadBlob, formatBytes, formatDuration } from '../shared/download.util';
import {
  AudioConvertOptions,
  AudioOutputFormat,
  ChannelOption,
  ConvertedAudioResult,
  Mp3Bitrate,
  SampleRateOption,
  WavBitDepth,
  convertAudioFile,
} from './audio-converter.engine';

interface AudioJob {
  readonly id: number;
  readonly file: File;
  readonly status: 'pending' | 'converting' | 'done' | 'error';
  readonly progress: number;
  readonly result?: ConvertedAudioResult;
  readonly previewUrl?: string;
  readonly error?: string;
}

@Component({
  selector: 'app-audio-converter-page',
  imports: [ToolShellComponent],
  templateUrl: './audio-converter-page.component.html',
  styleUrl: './audio-converter-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AudioConverterPageComponent implements OnDestroy {
  private nextId = 1;

  readonly dragging = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly jobs = signal<readonly AudioJob[]>([]);
  readonly format = signal<AudioOutputFormat>('mp3');
  readonly mp3Bitrate = signal<Mp3Bitrate>(320);
  readonly wavBitDepth = signal<WavBitDepth>(16);
  readonly sampleRate = signal<SampleRateOption>('original');
  readonly channels = signal<ChannelOption>('original');
  readonly normalizePeak = signal<boolean>(false);

  readonly completedJobs = computed(() =>
    this.jobs().filter((job) => job.status === 'done' && job.result),
  );

  ngOnDestroy(): void {
    for (const job of this.jobs()) {
      if (job.previewUrl) URL.revokeObjectURL(job.previewUrl);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  onDragLeave(): void {
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const files = Array.from(event.dataTransfer?.files ?? []);
    this.addFiles(files);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.addFiles(files);
    input.value = '';
  }

  private addFiles(files: File[]): void {
    if (files.length === 0) return;
    this.error.set(null);
    this.notice.set(null);
    const created: AudioJob[] = files.map((file) => ({
      id: this.nextId++,
      file,
      status: 'pending',
      progress: 0,
    }));
    this.jobs.update((list) => [...list, ...created]);
  }

  removeJob(id: number): void {
    const target = this.jobs().find((j) => j.id === id);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    this.jobs.update((list) => list.filter((j) => j.id !== id));
  }

  clearAll(): void {
    for (const job of this.jobs()) {
      if (job.previewUrl) URL.revokeObjectURL(job.previewUrl);
    }
    this.jobs.set([]);
    this.error.set(null);
    this.notice.set(null);
  }

  onFormatChange(event: Event): void {
    this.format.set((event.target as HTMLSelectElement).value as AudioOutputFormat);
  }

  onBitrateChange(event: Event): void {
    this.mp3Bitrate.set(Number((event.target as HTMLSelectElement).value) as Mp3Bitrate);
  }

  onBitDepthChange(event: Event): void {
    this.wavBitDepth.set(Number((event.target as HTMLSelectElement).value) as WavBitDepth);
  }

  onSampleRateChange(event: Event): void {
    const raw = (event.target as HTMLSelectElement).value;
    this.sampleRate.set(raw === 'original' ? 'original' : (Number(raw) as SampleRateOption));
  }

  onChannelsChange(event: Event): void {
    const raw = (event.target as HTMLSelectElement).value;
    this.channels.set(raw === 'original' ? 'original' : (Number(raw) as ChannelOption));
  }

  onNormalizeChange(event: Event): void {
    this.normalizePeak.set((event.target as HTMLInputElement).checked);
  }

  async convertAll(): Promise<void> {
    if (this.jobs().length === 0 || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);

    const options: AudioConvertOptions = {
      format: this.format(),
      mp3Bitrate: this.mp3Bitrate(),
      wavBitDepth: this.wavBitDepth(),
      sampleRate: this.sampleRate(),
      channels: this.channels(),
      normalizePeak: this.normalizePeak(),
    };

    let successCount = 0;

    for (const job of this.jobs()) {
      this.updateJob(job.id, (prev) => {
        if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return {
          ...prev,
          status: 'converting',
          progress: 0,
          error: undefined,
          previewUrl: undefined,
          result: undefined,
        };
      });

      try {
        const result = await convertAudioFile(job.file, options, (pct) => {
          this.updateJob(job.id, (prev) => ({ ...prev, progress: pct }));
        });
        const previewUrl = URL.createObjectURL(result.blob);
        this.updateJob(job.id, (prev) => ({
          ...prev,
          status: 'done',
          progress: 100,
          result,
          previewUrl,
        }));
        successCount++;
      } catch (err) {
        this.updateJob(job.id, (prev) => ({
          ...prev,
          status: 'error',
          error: err instanceof Error ? err.message : 'Erro ao converter o áudio.',
        }));
      }
    }

    this.busy.set(false);
    if (successCount > 0) {
      this.notice.set(`${successCount} arquivo(s) de áudio convertidos com sucesso.`);
    }
  }

  downloadOne(job: AudioJob): void {
    if (!job.result) return;
    downloadBlob(job.result.blob, job.result.filename);
  }

  async downloadAllZip(): Promise<void> {
    const completed = this.completedJobs();
    if (completed.length === 0) return;

    this.busy.set(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      for (const job of completed) {
        if (job.result) {
          zip.file(job.result.filename, job.result.blob);
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `audios-convertidos-${this.format()}.zip`);
    } finally {
      this.busy.set(false);
    }
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  formatTime(seconds: number): string {
    return formatDuration(seconds);
  }

  private updateJob(id: number, updater: (job: AudioJob) => AudioJob): void {
    this.jobs.update((list) => list.map((item) => (item.id === id ? updater(item) : item)));
  }
}
