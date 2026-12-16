import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ToolsSectionComponent } from './tools-section.component';

describe('ToolsSectionComponent', () => {
  it('renders only the 3 practical tools and filters by category', async () => {
    await TestBed.configureTestingModule({
      imports: [ToolsSectionComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ToolsSectionComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const cards = Array.from(el.querySelectorAll('.tool strong')).map((n) =>
      n.textContent?.trim(),
    );
    expect(cards).toEqual([
      'Estúdio de PDF',
      'Estúdio de Imagens',
      'Conversor de Áudio',
      'Datas em Planilhas → ISO',
      'Stickers de Prompts',
      'Acervo de Conhecimento',
    ]);

    fixture.componentInstance.setCategory('audio');
    fixture.detectChanges();
    const filtered = Array.from(el.querySelectorAll('.tool strong')).map((n) =>
      n.textContent?.trim(),
    );
    expect(filtered).toEqual(['Conversor de Áudio']);
  });
});
