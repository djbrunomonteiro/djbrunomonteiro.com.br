import { ChangeDetectionStrategy, Component, OnDestroy, signal } from '@angular/core';
import { ToolShellComponent } from '../shared/tool-shell/tool-shell.component';
import { downloadBlob, formatBytes, stripExtension } from '../shared/download.util';
import {
  PdfImageFormat,
  PdfPageSize,
  PdfRotation,
  RenderedPdfPage,
  extractAndRotatePdf,
  extractPdfText,
  getPdfPageCount,
  imagesToPdf,
  mergePdfs,
  pdfToImages,
} from './pdf-studio.engine';

type PdfTab = 'images-to-pdf' | 'pdf-to-images' | 'merge' | 'split';

interface PdfQueueItem {
  readonly id: number;
  readonly file: File;
  readonly sizeLabel: string;
  readonly pageCount?: number;
}

@Component({
  selector: 'app-pdf-studio-page',
  imports: [ToolShellComponent],
  templateUrl: './pdf-studio-page.component.html',
  styleUrl: './pdf-studio-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdfStudioPageComponent implements OnDestroy {
  private nextId = 1;

  readonly activeTab = signal<PdfTab>('images-to-pdf');
  readonly busy = signal(false);
  readonly progressText = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // Tab 1: Images -> PDF
  readonly imageItems = signal<readonly PdfQueueItem[]>([]);
  readonly pageSize = signal<PdfPageSize>('a4');
  readonly marginPt = signal<number>(20);

  // Tab 2: PDF -> Images
  readonly renderSourceFile = signal<File | null>(null);
  readonly imageFormat = signal<PdfImageFormat>('image/png');
  readonly renderScale = signal<number>(1.5);
  readonly renderedPages = signal<readonly RenderedPdfPage[]>([]);

  // Tab 3: Merge PDFs
  readonly mergeItems = signal<readonly PdfQueueItem[]>([]);

  // Tab 4: Split / Rotate / Extract text
  readonly splitFile = signal<File | null>(null);
  readonly splitPageCount = signal<number>(0);
  readonly pageRangeSpec = signal<string>('');
  readonly rotation = signal<PdfRotation>(0);
  readonly extractedText = signal<string | null>(null);

  ngOnDestroy(): void {
    this.revokeRenderedUrls();
  }

  setTab(tab: PdfTab): void {
    this.activeTab.set(tab);
    this.error.set(null);
    this.notice.set(null);
  }

  // --- Tab 1: Images -> PDF ---
  onImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.addImages(files);
    input.value = '';
  }

  onImagesDrop(event: DragEvent): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
      f.type.startsWith('image/'),
    );
    this.addImages(files);
  }

  private addImages(files: File[]): void {
    if (files.length === 0) return;
    this.error.set(null);
    const added: PdfQueueItem[] = files.map((file) => ({
      id: this.nextId++,
      file,
      sizeLabel: formatBytes(file.size),
    }));
    this.imageItems.update((list) => [...list, ...added]);
  }

  moveImage(index: number, delta: -1 | 1): void {
    this.imageItems.update((list) => this.swapItems(list, index, index + delta));
  }

  removeImage(id: number): void {
    this.imageItems.update((list) => list.filter((item) => item.id !== id));
  }

  onPageSizeChange(event: Event): void {
    this.pageSize.set((event.target as HTMLSelectElement).value as PdfPageSize);
  }

  onMarginChange(event: Event): void {
    this.marginPt.set(Number((event.target as HTMLSelectElement).value));
  }

  async convertImagesToPdf(): Promise<void> {
    const items = this.imageItems();
    if (items.length === 0) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const bytes = await imagesToPdf(
        items.map((i) => i.file),
        this.pageSize(),
        this.marginPt(),
      );
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const base = stripExtension(items[0].file.name);
      downloadBlob(blob, `${base}-combinado.pdf`);
      this.notice.set(`PDF gerado com ${items.length} página(s) (${formatBytes(blob.size)}).`);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao gerar PDF.');
    } finally {
      this.busy.set(false);
    }
  }

  // --- Tab 2: PDF -> Images ---
  onRenderPdfSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.revokeRenderedUrls();
      this.renderedPages.set([]);
      this.renderSourceFile.set(file);
      this.error.set(null);
      this.notice.set(null);
    }
    input.value = '';
  }

  onRenderPdfDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.revokeRenderedUrls();
      this.renderedPages.set([]);
      this.renderSourceFile.set(file);
      this.error.set(null);
    }
  }

  onImageFormatChange(event: Event): void {
    this.imageFormat.set((event.target as HTMLSelectElement).value as PdfImageFormat);
  }

  onRenderScaleChange(event: Event): void {
    this.renderScale.set(Number((event.target as HTMLSelectElement).value));
  }

  async convertPdfToImages(): Promise<void> {
    const file = this.renderSourceFile();
    if (!file) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.revokeRenderedUrls();
    this.renderedPages.set([]);

    try {
      const baseName = stripExtension(file.name);
      const pages = await pdfToImages(
        file,
        this.imageFormat(),
        this.renderScale(),
        0.92,
        baseName,
        (cur, total) => this.progressText.set(`Renderizando página ${cur} de ${total}...`),
      );
      this.renderedPages.set(pages);
      this.notice.set(`${pages.length} página(s) convertidas em imagem.`);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao renderizar páginas do PDF.');
    } finally {
      this.progressText.set(null);
      this.busy.set(false);
    }
  }

  downloadSingleImage(page: RenderedPdfPage): void {
    downloadBlob(page.blob, page.filename);
  }

  async downloadAllImagesZip(): Promise<void> {
    const pages = this.renderedPages();
    const file = this.renderSourceFile();
    if (pages.length === 0 || !file) return;

    this.busy.set(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      for (const page of pages) {
        zip.file(page.filename, page.blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${stripExtension(file.name)}-imagens.zip`);
    } finally {
      this.busy.set(false);
    }
  }

  // --- Tab 3: Merge PDFs ---
  async onMergeFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    await this.addMergeFiles(files);
    input.value = '';
  }

  async onMergeDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
      f.name.toLowerCase().endsWith('.pdf'),
    );
    await this.addMergeFiles(files);
  }

  private async addMergeFiles(files: File[]): Promise<void> {
    if (files.length === 0) return;
    this.error.set(null);
    const items: PdfQueueItem[] = [];
    for (const file of files) {
      let pageCount: number | undefined;
      try {
        pageCount = await getPdfPageCount(file);
      } catch {
        pageCount = undefined;
      }
      items.push({
        id: this.nextId++,
        file,
        sizeLabel: formatBytes(file.size),
        pageCount,
      });
    }
    this.mergeItems.update((list) => [...list, ...items]);
  }

  moveMergeItem(index: number, delta: -1 | 1): void {
    this.mergeItems.update((list) => this.swapItems(list, index, index + delta));
  }

  removeMergeItem(id: number): void {
    this.mergeItems.update((list) => list.filter((item) => item.id !== id));
  }

  async runMergePdfs(): Promise<void> {
    const items = this.mergeItems();
    if (items.length < 2) {
      this.error.set('Adicione pelo menos 2 arquivos PDF para juntar.');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const bytes = await mergePdfs(items.map((i) => i.file));
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      downloadBlob(blob, 'documentos-unificados.pdf');
      this.notice.set(
        `${items.length} PDFs unificados com sucesso (${formatBytes(blob.size)}).`,
      );
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao juntar os PDFs.');
    } finally {
      this.busy.set(false);
    }
  }

  // --- Tab 4: Split / Rotate / Extract text ---
  async onSplitFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      await this.loadSplitFile(file);
    }
    input.value = '';
  }

  async onSplitDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.loadSplitFile(file);
    }
  }

  private async loadSplitFile(file: File): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    this.extractedText.set(null);
    try {
      const count = await getPdfPageCount(file);
      this.splitFile.set(file);
      this.splitPageCount.set(count);
      this.pageRangeSpec.set(`1-${count}`);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Não foi possível ler o PDF.');
    }
  }

  onPageRangeInput(event: Event): void {
    this.pageRangeSpec.set((event.target as HTMLInputElement).value);
  }

  onRotationChange(event: Event): void {
    this.rotation.set(Number((event.target as HTMLSelectElement).value) as PdfRotation);
  }

  async runSplitRotate(): Promise<void> {
    const file = this.splitFile();
    if (!file) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const bytes = await extractAndRotatePdf(file, this.pageRangeSpec(), this.rotation());
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      downloadBlob(blob, `${stripExtension(file.name)}-editado.pdf`);
      this.notice.set(`Novo PDF gerado com sucesso (${formatBytes(blob.size)}).`);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao processar páginas.');
    } finally {
      this.busy.set(false);
    }
  }

  async runExtractText(): Promise<void> {
    const file = this.splitFile();
    if (!file) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const text = await extractPdfText(file);
      this.extractedText.set(text);
      this.notice.set('Texto extraído do PDF!');
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao extrair texto do PDF.');
    } finally {
      this.busy.set(false);
    }
  }

  async copyExtractedText(): Promise<void> {
    const text = this.extractedText();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    this.notice.set('Texto copiado para a área de transferência.');
  }

  downloadExtractedText(): void {
    const text = this.extractedText();
    const file = this.splitFile();
    if (!text || !file) return;
    downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${stripExtension(file.name)}.txt`);
  }

  preventDrag(event: DragEvent): void {
    event.preventDefault();
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  private swapItems<T>(list: readonly T[], a: number, b: number): T[] {
    if (b < 0 || b >= list.length) return [...list];
    const copy = [...list];
    [copy[a], copy[b]] = [copy[b], copy[a]];
    return copy;
  }

  private revokeRenderedUrls(): void {
    for (const page of this.renderedPages()) {
      URL.revokeObjectURL(page.previewUrl);
    }
  }
}
