import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { ToolShellComponent } from '../shared/tool-shell/tool-shell.component';
import { downloadBlob, formatBytes } from '../shared/download.util';
import {
  AspectPreset,
  CropRect,
  ImageOutputFormat,
  ProcessedImageResult,
  aspectRatioValue,
  clampCropRect,
  computeCenteredCrop,
  computeTargetDimensions,
  processImageFile,
} from './image-studio.engine';

type StudioTab = 'editor' | 'batch';
type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

interface BatchImageJob {
  readonly id: number;
  readonly file: File;
  readonly previewUrl: string;
  readonly status: 'pending' | 'processing' | 'done' | 'error';
  readonly result?: ProcessedImageResult;
  readonly error?: string;
}

@Component({
  selector: 'app-image-studio-page',
  imports: [ToolShellComponent],
  templateUrl: './image-studio-page.component.html',
  styleUrl: './image-studio-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageStudioPageComponent implements OnDestroy {
  private nextId = 1;
  private dragState: {
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
    stageW: number;
    stageH: number;
  } | null = null;

  readonly cropStageRef = viewChild<ElementRef<HTMLDivElement>>('cropStage');

  readonly activeTab = signal<StudioTab>('editor');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // --- Tab 1: Single Image Editor ---
  readonly editorFile = signal<File | null>(null);
  readonly orientedPreviewUrl = signal<string | null>(null);
  readonly orientedWidth = signal(0);
  readonly orientedHeight = signal(0);
  readonly rotation = signal<0 | 90 | 180 | 270>(0);
  readonly flipH = signal(false);
  readonly flipV = signal(false);
  readonly aspectPreset = signal<AspectPreset>('free');
  readonly crop = signal<CropRect>({ x: 0, y: 0, width: 1, height: 1 });
  readonly editorFormat = signal<ImageOutputFormat>('image/webp');
  readonly editorQuality = signal(85);
  readonly editorMaxWidth = signal<number>(0);
  readonly editorResult = signal<ProcessedImageResult | null>(null);

  readonly aspectPresets: readonly { id: AspectPreset; label: string }[] = [
    { id: 'free', label: 'Livre' },
    { id: '1:1', label: '1:1' },
    { id: '16:9', label: '16:9' },
    { id: '4:5', label: '4:5' },
    { id: '9:16', label: '9:16' },
    { id: '4:3', label: '4:3' },
  ];

  readonly outputDimensions = computed(() => {
    const w = this.orientedWidth();
    const h = this.orientedHeight();
    if (!w || !h) return { width: 0, height: 0 };
    const c = this.crop();
    const sw = Math.max(1, Math.round(c.width * w));
    const sh = Math.max(1, Math.round(c.height * h));
    const maxW = this.editorMaxWidth();
    return computeTargetDimensions(sw, sh, maxW > 0 ? maxW : undefined);
  });

  // --- Tab 2: Batch Compress / Convert ---
  readonly batchJobs = signal<readonly BatchImageJob[]>([]);
  readonly batchFormat = signal<ImageOutputFormat>('image/webp');
  readonly batchQuality = signal(82);
  readonly batchMaxWidth = signal<number>(0);

  readonly completedBatchJobs = computed(() =>
    this.batchJobs().filter((j) => j.status === 'done' && j.result),
  );

  readonly batchSavingsSummary = computed(() => {
    const done = this.completedBatchJobs();
    if (done.length === 0) return null;
    const before = done.reduce((acc, j) => acc + j.file.size, 0);
    const after = done.reduce((acc, j) => acc + (j.result?.outputSize ?? 0), 0);
    const pct = before > 0 ? Math.round(((before - after) / before) * 100) : 0;
    return { before, after, pct };
  });

  ngOnDestroy(): void {
    const preview = this.orientedPreviewUrl();
    if (preview) URL.revokeObjectURL(preview);
    for (const job of this.batchJobs()) {
      URL.revokeObjectURL(job.previewUrl);
    }
  }

  setTab(tab: StudioTab): void {
    this.activeTab.set(tab);
    this.error.set(null);
    this.notice.set(null);
  }

  preventDrag(event: DragEvent): void {
    event.preventDefault();
  }

  // --- Tab 1 Handlers ---
  async onEditorFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      await this.loadEditorFile(file);
    }
  }

  async onEditorDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await this.loadEditorFile(file);
    }
  }

  async loadEditorFile(file: File): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    this.editorFile.set(file);
    this.rotation.set(0);
    this.flipH.set(false);
    this.flipV.set(false);
    this.aspectPreset.set('free');
    this.crop.set({ x: 0, y: 0, width: 1, height: 1 });
    this.editorResult.set(null);
    await this.rebuildOrientedPreview();
  }

  async rotate90(): Promise<void> {
    const next = ((this.rotation() + 90) % 360) as 0 | 90 | 180 | 270;
    this.rotation.set(next);
    this.editorResult.set(null);
    await this.rebuildOrientedPreview();
    this.applyAspectPreset(this.aspectPreset());
  }

  async toggleFlipH(): Promise<void> {
    this.flipH.update((v) => !v);
    this.editorResult.set(null);
    await this.rebuildOrientedPreview();
  }

  async toggleFlipV(): Promise<void> {
    this.flipV.update((v) => !v);
    this.editorResult.set(null);
    await this.rebuildOrientedPreview();
  }

  applyAspectPreset(preset: AspectPreset): void {
    this.aspectPreset.set(preset);
    this.crop.set(computeCenteredCrop(this.orientedWidth(), this.orientedHeight(), preset));
    this.editorResult.set(null);
  }

  resetCrop(): void {
    this.aspectPreset.set('free');
    this.crop.set({ x: 0, y: 0, width: 1, height: 1 });
    this.editorResult.set(null);
  }

  onEditorFormatChange(event: Event): void {
    this.editorFormat.set((event.target as HTMLSelectElement).value as ImageOutputFormat);
    this.editorResult.set(null);
  }

  onEditorQualityInput(event: Event): void {
    this.editorQuality.set(Number((event.target as HTMLInputElement).value));
    this.editorResult.set(null);
  }

  onEditorMaxWidthChange(event: Event): void {
    this.editorMaxWidth.set(Number((event.target as HTMLSelectElement).value));
    this.editorResult.set(null);
  }

  startCropDrag(handle: DragHandle, event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const stageEl = this.cropStageRef()?.nativeElement;
    if (!stageEl) return;

    const rect = stageEl.getBoundingClientRect();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragState = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startCrop: this.crop(),
      stageW: rect.width,
      stageH: rect.height,
    };
  }

  onCropDragMove(event: PointerEvent): void {
    if (!this.dragState) return;
    const { handle, startX, startY, startCrop, stageW, stageH } = this.dragState;
    if (stageW <= 0 || stageH <= 0) return;

    const dx = (event.clientX - startX) / stageW;
    const dy = (event.clientY - startY) / stageH;

    if (handle === 'move') {
      this.crop.set(
        clampCropRect({
          x: startCrop.x + dx,
          y: startCrop.y + dy,
          width: startCrop.width,
          height: startCrop.height,
        }),
      );
      this.editorResult.set(null);
      return;
    }

    let left = startCrop.x;
    let top = startCrop.y;
    let right = startCrop.x + startCrop.width;
    let bottom = startCrop.y + startCrop.height;

    if (handle.includes('w')) left = Math.max(0, Math.min(right - 0.08, startCrop.x + dx));
    if (handle.includes('e')) right = Math.min(1, Math.max(left + 0.08, right + dx));
    if (handle.includes('n')) top = Math.max(0, Math.min(bottom - 0.08, startCrop.y + dy));
    if (handle.includes('s')) bottom = Math.min(1, Math.max(top + 0.08, bottom + dy));

    let width = right - left;
    let height = bottom - top;

    const lockedRatio = aspectRatioValue(this.aspectPreset());
    if (lockedRatio) {
      const imgRatio = stageW / stageH;
      const desiredHeight = (width * imgRatio) / lockedRatio;
      if (handle.includes('n')) {
        top = Math.max(0, bottom - desiredHeight);
        height = bottom - top;
        width = (height * lockedRatio) / imgRatio;
      } else {
        height = Math.min(1 - top, desiredHeight);
        width = (height * lockedRatio) / imgRatio;
      }
      if (handle.includes('w')) {
        left = Math.max(0, right - width);
      }
    }

    this.crop.set(clampCropRect({ x: left, y: top, width, height }, 0.08));
    this.editorResult.set(null);
  }

  endCropDrag(): void {
    this.dragState = null;
  }

  async exportEditorImage(downloadNow: boolean): Promise<void> {
    const file = this.editorFile();
    if (!file || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const maxW = this.editorMaxWidth();
      const res = await processImageFile(file, {
        format: this.editorFormat(),
        quality: this.editorQuality() / 100,
        maxWidth: maxW > 0 ? maxW : undefined,
        rotation: this.rotation(),
        flipH: this.flipH(),
        flipV: this.flipV(),
        crop: this.crop(),
      });
      this.editorResult.set(res);
      if (downloadNow) {
        downloadBlob(res.blob, res.filename);
        this.notice.set(
          `Imagem exportada (${res.width}×${res.height} · ${formatBytes(res.outputSize)}).`,
        );
      }
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao processar a imagem.');
    } finally {
      this.busy.set(false);
    }
  }

  clearEditor(): void {
    const prev = this.orientedPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.orientedPreviewUrl.set(null);
    this.editorFile.set(null);
    this.editorResult.set(null);
    this.orientedWidth.set(0);
    this.orientedHeight.set(0);
    this.error.set(null);
    this.notice.set(null);
  }

  private async rebuildOrientedPreview(): Promise<void> {
    const file = this.editorFile();
    if (!file) return;

    const bitmap = await createImageBitmap(file);
    try {
      const rot = this.rotation();
      const rotated = rot === 90 || rot === 270;
      const w = rotated ? bitmap.height : bitmap.width;
      const h = rotated ? bitmap.width : bitmap.height;

      const canvas = document.createElement('canvas');
      // Limit preview canvas to 1400px for crisp, snappy interaction
      const scale = Math.min(1, 1400 / Math.max(w, h));
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      if (rot !== 0) ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(this.flipH() ? -1 : 1, this.flipV() ? -1 : 1);
      ctx.drawImage(
        bitmap,
        (-bitmap.width * scale) / 2,
        (-bitmap.height * scale) / 2,
        bitmap.width * scale,
        bitmap.height * scale,
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.9),
      );
      if (!blob) return;

      const prev = this.orientedPreviewUrl();
      if (prev) URL.revokeObjectURL(prev);
      this.orientedPreviewUrl.set(URL.createObjectURL(blob));
      this.orientedWidth.set(w);
      this.orientedHeight.set(h);
    } finally {
      bitmap.close();
    }
  }

  // --- Tab 2 Handlers (Batch) ---
  onBatchFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addBatchFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  onBatchDrop(event: DragEvent): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
      f.type.startsWith('image/'),
    );
    this.addBatchFiles(files);
  }

  private addBatchFiles(files: File[]): void {
    if (files.length === 0) return;
    this.error.set(null);
    const added: BatchImageJob[] = files.map((file) => ({
      id: this.nextId++,
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'pending',
    }));
    this.batchJobs.update((list) => [...list, ...added]);
  }

  removeBatchJob(id: number): void {
    const target = this.batchJobs().find((j) => j.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    this.batchJobs.update((list) => list.filter((j) => j.id !== id));
  }

  clearBatch(): void {
    for (const job of this.batchJobs()) {
      URL.revokeObjectURL(job.previewUrl);
    }
    this.batchJobs.set([]);
    this.error.set(null);
    this.notice.set(null);
  }

  onBatchFormatChange(event: Event): void {
    this.batchFormat.set((event.target as HTMLSelectElement).value as ImageOutputFormat);
  }

  onBatchQualityInput(event: Event): void {
    this.batchQuality.set(Number((event.target as HTMLInputElement).value));
  }

  onBatchMaxWidthChange(event: Event): void {
    this.batchMaxWidth.set(Number((event.target as HTMLSelectElement).value));
  }

  async processBatch(): Promise<void> {
    if (this.batchJobs().length === 0 || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);

    const maxW = this.batchMaxWidth();
    let ok = 0;

    for (const job of this.batchJobs()) {
      this.updateBatchJob(job.id, (prev) => ({ ...prev, status: 'processing', error: undefined }));
      try {
        const result = await processImageFile(job.file, {
          format: this.batchFormat(),
          quality: this.batchQuality() / 100,
          maxWidth: maxW > 0 ? maxW : undefined,
        });
        this.updateBatchJob(job.id, (prev) => ({ ...prev, status: 'done', result }));
        ok++;
      } catch (err) {
        this.updateBatchJob(job.id, (prev) => ({
          ...prev,
          status: 'error',
          error: err instanceof Error ? err.message : 'Erro ao converter imagem.',
        }));
      }
    }

    this.busy.set(false);
    if (ok > 0) {
      this.notice.set(`${ok} imagem(ns) otimizada(s) com sucesso.`);
    }
  }

  downloadBatchItem(job: BatchImageJob): void {
    if (!job.result) return;
    downloadBlob(job.result.blob, job.result.filename);
  }

  async downloadBatchZip(): Promise<void> {
    const done = this.completedBatchJobs();
    if (done.length === 0) return;

    this.busy.set(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      for (const job of done) {
        if (job.result) zip.file(job.result.filename, job.result.blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'imagens-otimizadas.zip');
    } finally {
      this.busy.set(false);
    }
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  private updateBatchJob(id: number, updater: (job: BatchImageJob) => BatchImageJob): void {
    this.batchJobs.update((list) => list.map((j) => (j.id === id ? updater(j) : j)));
  }
}
