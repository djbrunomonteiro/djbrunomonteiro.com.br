import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  it('toggles between dark and light themes and persists to localStorage', () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    const service = TestBed.inject(ThemeService);
    service.setTheme('dark');
    TestBed.flushEffects();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('bm.theme.v1')).toBe('dark');

    service.toggle();
    TestBed.flushEffects();
    expect(service.isLight()).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('bm.theme.v1')).toBe('light');
  });
});
