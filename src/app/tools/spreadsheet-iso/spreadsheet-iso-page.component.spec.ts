import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { SpreadsheetIsoPageComponent } from './spreadsheet-iso-page.component';

describe('SpreadsheetIsoPageComponent', () => {
  it('loads sample spreadsheet, detects date columns, and renders ISO preview', async () => {
    await TestBed.configureTestingModule({
      imports: [SpreadsheetIsoPageComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SpreadsheetIsoPageComponent);
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    cmp.loadSample();
    fixture.detectChanges();

    const res = cmp.result();
    expect(res).not.toBeNull();
    expect(res!.stats.totalRows).toBe(4);
    expect(res!.stats.convertedCells).toBe(11);
    expect(res!.stats.unrecognizedCells).toBe(1);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('2026-12-16');
    expect(text).toContain('2027-01-05');
    expect(text).toContain('data-invalida');
  });
});
