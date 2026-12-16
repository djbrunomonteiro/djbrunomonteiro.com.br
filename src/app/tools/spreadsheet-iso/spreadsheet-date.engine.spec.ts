import { describe, expect, it } from 'vitest';
import {
  DateConversionOptions,
  convertSpreadsheetRows,
  detectDateColumns,
  formatIsoDate,
  parseDateValue,
  parseDelimitedText,
  serializeDelimited,
} from './spreadsheet-date.engine';

const BR_OPTIONS: DateConversionOptions = {
  outputFormat: 'date',
  ambiguousOrder: 'DMY',
  timezoneOffset: '-03:00',
  parseExcelSerial: true,
  parseUnixTimestamp: false,
};

describe('spreadsheet-date.engine', () => {
  it('parses Brazilian DD/MM/YYYY and 2-digit year dates', () => {
    const parsed = parseDateValue('16/12/2026', BR_OPTIONS);
    expect(parsed).toEqual({
      year: 2026,
      month: 12,
      day: 16,
      hour: 0,
      minute: 0,
      second: 0,
      hasTime: false,
    });
    expect(formatIsoDate(parsed!, BR_OPTIONS)).toBe('2026-12-16');

    const shortYear = parseDateValue('05/01/27', BR_OPTIONS);
    expect(formatIsoDate(shortYear!, BR_OPTIONS)).toBe('2027-01-05');
  });

  it('respects ambiguousOrder DMY vs MDY and auto-swaps unambiguous dates', () => {
    const dmy = parseDateValue('05/06/2026', { ...BR_OPTIONS, ambiguousOrder: 'DMY' });
    const mdy = parseDateValue('05/06/2026', { ...BR_OPTIONS, ambiguousOrder: 'MDY' });
    expect(formatIsoDate(dmy!, BR_OPTIONS)).toBe('2026-06-05');
    expect(formatIsoDate(mdy!, BR_OPTIONS)).toBe('2026-05-06');

    // Unambiguous US date still parses cleanly even in DMY mode
    const unambiguous = parseDateValue('12/25/2026', BR_OPTIONS);
    expect(formatIsoDate(unambiguous!, BR_OPTIONS)).toBe('2026-12-25');
  });

  it('parses textual Portuguese and English dates and Excel serials', () => {
    const pt = parseDateValue('15 de fevereiro de 2027', BR_OPTIONS);
    expect(formatIsoDate(pt!, BR_OPTIONS)).toBe('2027-02-15');

    const en = parseDateValue('Dec 16, 2026 18:30', BR_OPTIONS);
    expect(
      formatIsoDate(en!, { outputFormat: 'datetime-local', timezoneOffset: '-03:00' }),
    ).toBe('2026-12-16T18:30:00');

    // 46372 is 2026-12-16 in Excel serial
    const serial = parseDateValue(46372, BR_OPTIONS);
    expect(formatIsoDate(serial!, BR_OPTIONS)).toBe('2026-12-16');
  });

  it('converts local time to UTC using configured timezoneOffset', () => {
    const parsed = parseDateValue('16/12/2026 22:30:00', BR_OPTIONS);
    const utc = formatIsoDate(parsed!, {
      outputFormat: 'datetime-utc',
      timezoneOffset: '-03:00',
    });
    expect(utc).toBe('2026-12-17T01:30:00Z');
  });

  it('rejects invalid calendar dates like 31/02/2026', () => {
    expect(parseDateValue('31/02/2026', BR_OPTIONS)).toBeNull();
    expect(parseDateValue('texto-qualquer', BR_OPTIONS)).toBeNull();
  });

  it('auto-detects date columns and converts selected rows accurately', () => {
    const rows = parseDelimitedText(
      'ID;Nome;Data Cadastro;Valor\n1;Ana;16/12/2026;100\n2;Bruno;17/12/2026;200\n3;Carla;invalida;300',
      ';',
    );
    const detected = detectDateColumns(rows, true, BR_OPTIONS);
    expect(detected).toEqual([2]);

    const result = convertSpreadsheetRows(rows, true, new Set(detected), BR_OPTIONS);
    expect(result.stats.convertedCells).toBe(2);
    expect(result.stats.unrecognizedCells).toBe(1);
    expect(result.rows[0][2].converted).toBe('2026-12-16');
    expect(result.rows[2][2].status).toBe('unrecognized');

    const csv = serializeDelimited(result.headers, result.rows, true, ';');
    expect(csv).toContain('1;Ana;2026-12-16;100');
  });
});
