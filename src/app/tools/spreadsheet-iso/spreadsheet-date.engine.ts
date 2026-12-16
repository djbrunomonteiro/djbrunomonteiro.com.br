export type IsoOutputFormat = 'date' | 'datetime-local' | 'datetime-utc' | 'datetime-offset';

export type AmbiguousDateOrder = 'DMY' | 'MDY';

export interface DateConversionOptions {
  readonly outputFormat: IsoOutputFormat;
  readonly ambiguousOrder: AmbiguousDateOrder;
  readonly timezoneOffset: string; // e.g. '-03:00', '+00:00'
  readonly parseExcelSerial: boolean;
  readonly parseUnixTimestamp: boolean;
}

export interface ParsedDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number;
  minute: number;
  second: number;
  hasTime: boolean;
}

export interface SheetTable {
  readonly name: string;
  readonly rows: readonly (readonly (string | number | boolean | Date | null | undefined)[])[];
}

export interface ConvertedCell {
  readonly original: string;
  readonly converted: string;
  readonly changed: boolean;
  readonly status: 'converted' | 'unchanged' | 'unrecognized' | 'empty';
}

export interface ConversionResult {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly ConvertedCell[])[];
  readonly stats: {
    readonly totalRows: number;
    readonly convertedCells: number;
    readonly unrecognizedCells: number;
  };
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  janeiro: 1,
  january: 1,
  fev: 2,
  fevereiro: 2,
  feb: 2,
  february: 2,
  mar: 3,
  marco: 3,
  março: 3,
  march: 3,
  abr: 4,
  abril: 4,
  apr: 4,
  april: 4,
  mai: 5,
  maio: 5,
  may: 5,
  jun: 6,
  junho: 6,
  june: 6,
  jul: 7,
  julho: 7,
  july: 7,
  ago: 8,
  agosto: 8,
  aug: 8,
  august: 8,
  set: 9,
  setembro: 9,
  sep: 9,
  sept: 9,
  september: 9,
  out: 10,
  outubro: 10,
  oct: 10,
  october: 10,
  nov: 11,
  novembro: 11,
  november: 11,
  dez: 12,
  dezembro: 12,
  dec: 12,
  december: 12,
};

const DATE_HEADER_HINT =
  /(^|[_\s-])(data|date|dt|dia|criado|atualizado|vencimento|nascimento|emissao|emissão|pagamento|inicio|início|termino|término|fim|timestamp|created|updated)($|[_\s-])/i;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

function normalizeTwoDigitYear(year: number): number {
  if (year >= 100) {
    return year;
  }
  return year <= 49 ? 2000 + year : 1900 + year;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const test = new Date(Date.UTC(year, month - 1, day));
  return (
    test.getUTCFullYear() === year &&
    test.getUTCMonth() === month - 1 &&
    test.getUTCDate() === day
  );
}

function parseTimePart(raw?: string): {
  hour: number;
  minute: number;
  second: number;
  hasTime: boolean;
} | null {
  if (!raw || !raw.trim()) {
    return { hour: 0, minute: 0, second: 0, hasTime: false };
  }
  const match = raw
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:\s*(am|pm))?(?:Z|[+-]\d{2}:?\d{2})?$/i);
  if (!match) {
    return null;
  }
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] ? Number(match[3]) : 0;
  const meridiem = match[4]?.toLowerCase();

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
  }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }
  return { hour, minute, second, hasTime: true };
}

function excelSerialToParts(serial: number): ParsedDateParts | null {
  // Valid Excel serial range roughly 1900-01-01 (1) to 2199-12-31 (~109573)
  if (!Number.isFinite(serial) || serial < 1 || serial > 109573) {
    return null;
  }
  const wholeDays = Math.floor(serial);
  const fractionalDay = serial - wholeDays;
  // Excel epoch is 1899-12-30 (accounting for Excel's 1900 leap year bug)
  const utcMs = Date.UTC(1899, 11, 30) + wholeDays * 86_400_000;
  const totalSeconds = Math.round(fractionalDay * 86_400);
  const finalDate = new Date(utcMs + totalSeconds * 1000);

  return {
    year: finalDate.getUTCFullYear(),
    month: finalDate.getUTCMonth() + 1,
    day: finalDate.getUTCDate(),
    hour: finalDate.getUTCHours(),
    minute: finalDate.getUTCMinutes(),
    second: finalDate.getUTCSeconds(),
    hasTime: fractionalDay > 0.000001,
  };
}

function resolveDayMonth(
  first: number,
  second: number,
  order: AmbiguousDateOrder,
): { day: number; month: number } | null {
  if (first > 12 && second <= 12) {
    return { day: first, month: second };
  }
  if (second > 12 && first <= 12) {
    return { day: second, month: first };
  }
  if (first <= 12 && second <= 12) {
    return order === 'DMY' ? { day: first, month: second } : { day: second, month: first };
  }
  return null;
}

export function parseDateValue(
  raw: string | number | boolean | Date | null | undefined,
  options: Pick<
    DateConversionOptions,
    'ambiguousOrder' | 'parseExcelSerial' | 'parseUnixTimestamp'
  >,
): ParsedDateParts | null {
  if (raw === null || raw === undefined || typeof raw === 'boolean') {
    return null;
  }

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    const hasTime =
      raw.getHours() !== 0 || raw.getMinutes() !== 0 || raw.getSeconds() !== 0;
    return {
      year: raw.getFullYear(),
      month: raw.getMonth() + 1,
      day: raw.getDate(),
      hour: raw.getHours(),
      minute: raw.getMinutes(),
      second: raw.getSeconds(),
      hasTime,
    };
  }

  if (typeof raw === 'number') {
    if (options.parseUnixTimestamp && (raw >= 946_684_800 || raw >= 946_684_800_000)) {
      const ms = raw > 10_000_000_000 ? raw : raw * 1000;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) {
        return {
          year: d.getUTCFullYear(),
          month: d.getUTCMonth() + 1,
          day: d.getUTCDate(),
          hour: d.getUTCHours(),
          minute: d.getUTCMinutes(),
          second: d.getUTCSeconds(),
          hasTime: true,
        };
      }
    }
    if (options.parseExcelSerial) {
      return excelSerialToParts(raw);
    }
    return null;
  }

  const text = raw.trim();
  if (!text) return null;

  // Numeric string (Excel serial or Unix timestamp)
  if (/^\d+(?:[.,]\d+)?$/.test(text)) {
    const numeric = Number(text.replace(',', '.'));
    if (options.parseUnixTimestamp && /^\d{10}(\d{3})?$/.test(text)) {
      const ms = text.length === 13 ? numeric : numeric * 1000;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime()) && d.getUTCFullYear() >= 1970 && d.getUTCFullYear() <= 2150) {
        return {
          year: d.getUTCFullYear(),
          month: d.getUTCMonth() + 1,
          day: d.getUTCDate(),
          hour: d.getUTCHours(),
          minute: d.getUTCMinutes(),
          second: d.getUTCSeconds(),
          hasTime: true,
        };
      }
    }
    if (options.parseExcelSerial && numeric >= 20000 && numeric <= 109573) {
      return excelSerialToParts(numeric);
    }
    return null;
  }

  // 1. ISO-like YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD with optional time
  const isoMatch = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s]+(.+))?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const time = parseTimePart(isoMatch[4]);
    if (time && isValidCalendarDate(year, month, day)) {
      return { year, month, day, ...time };
    }
    return null;
  }

  // 2. DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, MM/DD/YYYY (2 or 4 digit year)
  const slashMatch = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[T\s,]+(.+))?$/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = normalizeTwoDigitYear(Number(slashMatch[3]));
    const resolved = resolveDayMonth(first, second, options.ambiguousOrder);
    const time = parseTimePart(slashMatch[4]);
    if (resolved && time && isValidCalendarDate(year, resolved.month, resolved.day)) {
      return { year, month: resolved.month, day: resolved.day, ...time };
    }
    return null;
  }

  // 3. Textual day-month-year: "16 de dezembro de 2026", "16 dez 2026", "16-Dec-2026"
  const dmyTextMatch = text.match(
    /^(\d{1,2})(?:\s+de\s+|[\s/-]+)([a-zA-ZçÇ]+)(?:\s+de\s+|[\s/,-]+)(\d{2,4})(?:[\s,]+(.+))?$/,
  );
  if (dmyTextMatch) {
    const day = Number(dmyTextMatch[1]);
    const monthKey = dmyTextMatch[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const month = MONTH_MAP[monthKey] ?? MONTH_MAP[dmyTextMatch[2].toLowerCase()];
    const year = normalizeTwoDigitYear(Number(dmyTextMatch[3]));
    const time = parseTimePart(dmyTextMatch[4]);
    if (month && time && isValidCalendarDate(year, month, day)) {
      return { year, month, day, ...time };
    }
  }

  // 4. Textual month-day-year: "Dec 16, 2026", "December 16 2026"
  const mdyTextMatch = text.match(
    /^([a-zA-ZçÇ]+)\s+(\d{1,2}),?\s+(\d{2,4})(?:[\s,]+(.+))?$/,
  );
  if (mdyTextMatch) {
    const monthKey = mdyTextMatch[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const month = MONTH_MAP[monthKey] ?? MONTH_MAP[mdyTextMatch[1].toLowerCase()];
    const day = Number(mdyTextMatch[2]);
    const year = normalizeTwoDigitYear(Number(mdyTextMatch[3]));
    const time = parseTimePart(mdyTextMatch[4]);
    if (month && time && isValidCalendarDate(year, month, day)) {
      return { year, month, day, ...time };
    }
  }

  return null;
}

function parseOffsetMinutes(offset: string): number {
  const match = offset.trim().match(/^([+-])(\d{2}):?(\d{2})$/);
  if (!match) return 0;
  const sign = match[1] === '-' ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
}

export function formatIsoDate(
  parts: ParsedDateParts,
  options: Pick<DateConversionOptions, 'outputFormat' | 'timezoneOffset'>,
): string {
  const datePart = `${pad4(parts.year)}-${pad2(parts.month)}-${pad2(parts.day)}`;
  if (options.outputFormat === 'date') {
    return datePart;
  }

  const timePart = `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
  if (options.outputFormat === 'datetime-local') {
    return `${datePart}T${timePart}`;
  }

  if (options.outputFormat === 'datetime-offset') {
    return `${datePart}T${timePart}${options.timezoneOffset || '-03:00'}`;
  }

  // datetime-utc: convert from chosen local timezoneOffset to UTC
  const offsetMin = parseOffsetMinutes(options.timezoneOffset || '-03:00');
  const localAsUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const utcDate = new Date(localAsUtcMs - offsetMin * 60_000);
  return `${pad4(utcDate.getUTCFullYear())}-${pad2(utcDate.getUTCMonth() + 1)}-${pad2(
    utcDate.getUTCDate(),
  )}T${pad2(utcDate.getUTCHours())}:${pad2(utcDate.getUTCMinutes())}:${pad2(
    utcDate.getUTCSeconds(),
  )}Z`;
}

export function detectDateColumns(
  rows: readonly (readonly (string | number | boolean | Date | null | undefined)[])[],
  hasHeader: boolean,
  options: Pick<
    DateConversionOptions,
    'ambiguousOrder' | 'parseExcelSerial' | 'parseUnixTimestamp'
  >,
): number[] {
  if (rows.length === 0) return [];
  const colCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const headerRow = hasHeader ? rows[0] : [];
  const dataRows = (hasHeader ? rows.slice(1) : rows).slice(0, 60);
  const detected: number[] = [];

  for (let col = 0; col < colCount; col++) {
    const headerText = String(headerRow[col] ?? '').trim();
    const headerLooksLikeDate = DATE_HEADER_HINT.test(headerText);

    let nonEmpty = 0;
    let parsed = 0;

    for (const row of dataRows) {
      const value = row[col];
      if (value === null || value === undefined || String(value).trim() === '') {
        continue;
      }
      nonEmpty++;
      // Avoid false-positive plain small integers unless header hints date
      if (
        typeof value === 'number' &&
        !headerLooksLikeDate &&
        (value < 25569 || value > 73050)
      ) {
        continue;
      }
      if (parseDateValue(value, options)) {
        parsed++;
      }
    }

    if (nonEmpty > 0 && parsed / nonEmpty >= 0.5) {
      detected.push(col);
    }
  }

  return detected;
}

function cellToDisplayString(
  value: string | number | boolean | Date | null | undefined,
): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    return `${pad2(value.getDate())}/${pad2(value.getMonth() + 1)}/${value.getFullYear()}`;
  }
  return String(value);
}

export function convertSpreadsheetRows(
  rows: readonly (readonly (string | number | boolean | Date | null | undefined)[])[],
  hasHeader: boolean,
  selectedColumns: ReadonlySet<number>,
  options: DateConversionOptions,
): ConversionResult {
  const colCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const headers: string[] = [];

  for (let c = 0; c < colCount; c++) {
    if (hasHeader && rows[0]?.[c] !== undefined && String(rows[0][c]).trim() !== '') {
      headers.push(String(rows[0][c]).trim());
    } else {
      headers.push(`Coluna ${c + 1}`);
    }
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;
  let convertedCells = 0;
  let unrecognizedCells = 0;

  const convertedRows: ConvertedCell[][] = dataRows.map((row) => {
    const out: ConvertedCell[] = [];
    for (let c = 0; c < colCount; c++) {
      const raw = row[c];
      const original = cellToDisplayString(raw);
      if (!selectedColumns.has(c)) {
        out.push({
          original,
          converted: original,
          changed: false,
          status: original ? 'unchanged' : 'empty',
        });
        continue;
      }

      if (raw === null || raw === undefined || original.trim() === '') {
        out.push({ original: '', converted: '', changed: false, status: 'empty' });
        continue;
      }

      const parsed = parseDateValue(raw, options);
      if (!parsed) {
        unrecognizedCells++;
        out.push({
          original,
          converted: original,
          changed: false,
          status: 'unrecognized',
        });
        continue;
      }

      const iso = formatIsoDate(parsed, options);
      convertedCells++;
      out.push({
        original,
        converted: iso,
        changed: iso !== original.trim(),
        status: 'converted',
      });
    }
    return out;
  });

  return {
    headers,
    rows: convertedRows,
    stats: {
      totalRows: convertedRows.length,
      convertedCells,
      unrecognizedCells,
    },
  };
}

export function detectDelimiter(text: string): string {
  const sampleLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 5);
  if (sampleLines.length === 0) return '\t';

  const candidates = ['\t', ';', ','];
  let best = '\t';
  let bestScore = -1;

  for (const delimiter of candidates) {
    const counts = sampleLines.map((line) => line.split(delimiter).length - 1);
    const total = counts.reduce((sum, n) => sum + n, 0);
    if (total > bestScore) {
      bestScore = total;
      best = delimiter;
    }
  }
  return bestScore > 0 ? best : '\t';
}

export function parseDelimitedText(text: string, delimiter?: string): string[][] {
  const sep = delimiter ?? detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === sep) {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Drop trailing completely empty rows
  while (rows.length > 0 && rows[rows.length - 1].every((cell) => cell.trim() === '')) {
    rows.pop();
  }

  return rows;
}

export function serializeDelimited(
  headers: readonly string[],
  rows: readonly (readonly ConvertedCell[])[],
  includeHeader: boolean,
  delimiter: ',' | ';' | '\t',
): string {
  const escapeCell = (value: string): string => {
    if (delimiter === '\t') {
      return value.replace(/\t/g, ' ').replace(/\r?\n/g, ' ');
    }
    if (value.includes('"') || value.includes(delimiter) || /[\r\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const lines: string[] = [];
  if (includeHeader) {
    lines.push(headers.map(escapeCell).join(delimiter));
  }
  for (const row of rows) {
    lines.push(row.map((cell) => escapeCell(cell.converted)).join(delimiter));
  }
  return lines.join('\n');
}
