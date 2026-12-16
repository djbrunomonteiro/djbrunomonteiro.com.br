import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ToolShellComponent } from '../shared/tool-shell/tool-shell.component';
import { downloadBlob, stripExtension } from '../shared/download.util';
import {
  AmbiguousDateOrder,
  DateConversionOptions,
  IsoOutputFormat,
  SheetTable,
  convertSpreadsheetRows,
  detectDateColumns,
  parseDelimitedText,
  serializeDelimited,
} from './spreadsheet-date.engine';

type InputMode = 'file' | 'paste';

const SAMPLE_DATA = `ID;Cliente;Data Cadastro;Vencimento;Ultimo Acesso;Valor
101;Ana Paula;16/12/2026;05/01/2027;16/12/2026 14:35:00;R$ 450,00
102;Bruno Silva;16 dez 2026;20-01-2027;2026/12/15 09:10;R$ 1.200,00
103;Carla Dias;12/03/26;15 de fevereiro de 2027;Dec 16, 2026 18:00;R$ 890,50
104;Diego Souza;46372;28.02.2027;data-invalida;R$ 320,00`;

@Component({
  selector: 'app-spreadsheet-iso-page',
  imports: [ToolShellComponent],
  templateUrl: './spreadsheet-iso-page.component.html',
  styleUrl: './spreadsheet-iso-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpreadsheetIsoPageComponent {
  readonly inputMode = signal<InputMode>('file');
  readonly dragging = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly sourceFilename = signal('planilha');
  readonly sheets = signal<readonly SheetTable[]>([]);
  readonly activeSheetIndex = signal(0);
  readonly pastedText = signal('');

  readonly hasHeader = signal(true);
  readonly outputFormat = signal<IsoOutputFormat>('date');
  readonly ambiguousOrder = signal<AmbiguousDateOrder>('DMY');
  readonly timezoneOffset = signal('-03:00');
  readonly parseExcelSerial = signal(true);
  readonly parseUnixTimestamp = signal(false);
  readonly selectedColumns = signal<ReadonlySet<number>>(new Set());

  readonly activeSheet = computed<SheetTable | null>(() => {
    const list = this.sheets();
    return list[this.activeSheetIndex()] ?? null;
  });

  readonly options = computed<DateConversionOptions>(() => ({
    outputFormat: this.outputFormat(),
    ambiguousOrder: this.ambiguousOrder(),
    timezoneOffset: this.timezoneOffset(),
    parseExcelSerial: this.parseExcelSerial(),
    parseUnixTimestamp: this.parseUnixTimestamp(),
  }));

  readonly result = computed(() => {
    const sheet = this.activeSheet();
    if (!sheet) return null;
    return convertSpreadsheetRows(
      sheet.rows,
      this.hasHeader(),
      this.selectedColumns(),
      this.options(),
    );
  });

  readonly previewRows = computed(() => this.result()?.rows.slice(0, 80) ?? []);

  readonly showTimezoneControl = computed(
    () => this.outputFormat() === 'datetime-offset' || this.outputFormat() === 'datetime-utc',
  );

  setInputMode(mode: InputMode): void {
    this.inputMode.set(mode);
    this.error.set(null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  onDragLeave(): void {
    this.dragging.set(false);
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.loadFile(file);
    }
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      await this.loadFile(file);
    }
    input.value = '';
  }

  async loadFile(file: File): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.notice.set(null);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      this.sourceFilename.set(stripExtension(file.name));

      if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
        const text = await file.text();
        const rows = parseDelimitedText(text);
        if (rows.length === 0) {
          throw new Error('O arquivo está vazio.');
        }
        this.applySheets([{ name: 'Planilha', rows }]);
      } else if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
        const XLSX = await import('xlsx');
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
        const tables: SheetTable[] = workbook.SheetNames.map((name) => {
          const sheet = workbook.Sheets[name];
          const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
            header: 1,
            raw: true,
            defval: '',
          });
          return { name, rows };
        }).filter((t) => t.rows.length > 0);

        if (tables.length === 0) {
          throw new Error('Nenhuma aba com dados encontrada na planilha.');
        }
        this.applySheets(tables);
      } else {
        throw new Error('Formato não suportado. Use .xlsx, .xls, .ods, .csv ou .tsv.');
      }
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao ler o arquivo.');
    } finally {
      this.loading.set(false);
    }
  }

  onPastedInput(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.pastedText.set(value);
  }

  parsePasted(): void {
    this.error.set(null);
    this.notice.set(null);
    const text = this.pastedText().trim();
    if (!text) {
      this.error.set('Cole alguns dados tabulares (do Excel, Google Sheets ou CSV) primeiro.');
      return;
    }
    const rows = parseDelimitedText(text);
    if (rows.length === 0) {
      this.error.set('Não foi possível interpretar linhas válidas no texto colado.');
      return;
    }
    this.sourceFilename.set('dados-colados');
    this.applySheets([{ name: 'Dados colados', rows }]);
  }

  loadSample(): void {
    this.inputMode.set('paste');
    this.pastedText.set(SAMPLE_DATA);
    this.sourceFilename.set('exemplo-datas');
    this.error.set(null);
    this.notice.set('Exemplo carregado! Veja as colunas de data detectadas automaticamente abaixo.');
    this.applySheets([{ name: 'Exemplo', rows: parseDelimitedText(SAMPLE_DATA, ';') }]);
  }

  selectSheet(index: number): void {
    this.activeSheetIndex.set(index);
    const sheet = this.sheets()[index];
    if (sheet) {
      this.autoDetectColumns(sheet);
    }
  }

  toggleColumn(colIndex: number): void {
    const next = new Set(this.selectedColumns());
    if (next.has(colIndex)) {
      next.delete(colIndex);
    } else {
      next.add(colIndex);
    }
    this.selectedColumns.set(next);
  }

  redetectColumns(): void {
    const sheet = this.activeSheet();
    if (sheet) {
      this.autoDetectColumns(sheet);
      this.notice.set('Colunas de data detectadas novamente.');
    }
  }

  onHasHeaderChange(event: Event): void {
    this.hasHeader.set((event.target as HTMLInputElement).checked);
  }

  onOutputFormatChange(event: Event): void {
    this.outputFormat.set((event.target as HTMLSelectElement).value as IsoOutputFormat);
  }

  onAmbiguousOrderChange(event: Event): void {
    this.ambiguousOrder.set((event.target as HTMLSelectElement).value as AmbiguousDateOrder);
  }

  onTimezoneChange(event: Event): void {
    this.timezoneOffset.set((event.target as HTMLSelectElement).value);
  }

  onExcelSerialChange(event: Event): void {
    this.parseExcelSerial.set((event.target as HTMLInputElement).checked);
  }

  onUnixTimestampChange(event: Event): void {
    this.parseUnixTimestamp.set((event.target as HTMLInputElement).checked);
  }

  async exportXlsx(): Promise<void> {
    const res = this.result();
    const sheet = this.activeSheet();
    if (!res || !sheet) return;

    const XLSX = await import('xlsx');
    const aoa: string[][] = [];
    if (this.hasHeader()) {
      aoa.push([...res.headers]);
    }
    for (const row of res.rows) {
      aoa.push(row.map((cell) => cell.converted));
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31) || 'ISO');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      `${this.sourceFilename()}-iso.xlsx`,
    );
  }

  exportCsv(delimiter: ',' | ';'): void {
    const res = this.result();
    if (!res) return;
    const csv = serializeDelimited(res.headers, res.rows, this.hasHeader(), delimiter);
    // Include UTF-8 BOM so Excel BR opens accented characters cleanly
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const suffix = delimiter === ';' ? 'excel-br' : 'iso';
    downloadBlob(blob, `${this.sourceFilename()}-${suffix}.csv`);
  }

  async copyAsTsv(): Promise<void> {
    const res = this.result();
    if (!res) return;
    const tsv = serializeDelimited(res.headers, res.rows, this.hasHeader(), '\t');
    await navigator.clipboard.writeText(tsv);
    this.notice.set('Resultado copiado! Agora é só colar (Ctrl+V) direto no Excel ou Google Sheets.');
  }

  clearAll(): void {
    this.sheets.set([]);
    this.activeSheetIndex.set(0);
    this.selectedColumns.set(new Set());
    this.pastedText.set('');
    this.error.set(null);
    this.notice.set(null);
  }

  private applySheets(tables: SheetTable[]): void {
    this.sheets.set(tables);
    this.activeSheetIndex.set(0);
    if (tables[0]) {
      this.autoDetectColumns(tables[0]);
    }
  }

  private autoDetectColumns(sheet: SheetTable): void {
    const detected = detectDateColumns(sheet.rows, this.hasHeader(), this.options());
    this.selectedColumns.set(new Set(detected));
  }
}
