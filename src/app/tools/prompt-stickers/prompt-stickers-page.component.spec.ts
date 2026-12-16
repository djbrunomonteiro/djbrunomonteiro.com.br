import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { PromptStickersPageComponent } from './prompt-stickers-page.component';

describe('PromptStickersPageComponent', () => {
  it('fills variables in Estudo Dinâmico & Imersivo and updates live preview', async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [PromptStickersPageComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(PromptStickersPageComponent);
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect(cmp.modalMode()).toBe('closed');
    cmp.selectSticker(cmp.allStickers()[0]);
    expect(cmp.modalMode()).toBe('use');

    cmp.setFieldValue('tema', 'Matemática básica');
    cmp.setFieldValue('nivel', 'Iniciante');
    fixture.detectChanges();

    expect(cmp.renderedPrompt()).toContain('Matemática básica');
    expect(cmp.renderedPrompt()).toContain('Iniciante');
    expect(cmp.missingFields()).toEqual([]);

    // Creates a custom sticker in edit modal and saves to state
    cmp.startCreate();
    expect(cmp.modalMode()).toBe('edit');
    cmp.draftTitle.set('Revisão Rápida');
    cmp.draftTemplate.set('Resuma {{assunto}} em 5 tópicos.');
    cmp.saveDraft();
    fixture.detectChanges();

    expect(cmp.customStickers().length).toBe(1);
    expect(cmp.activeSticker()?.title).toBe('Revisão Rápida');
    expect(cmp.modalMode()).toBe('use');

    cmp.closeModal();
    expect(cmp.modalMode()).toBe('closed');

    // Creates a custom category and selects it
    cmp.openAddCategory();
    cmp.newCategoryName.set('Finanças Pessoais');
    cmp.confirmAddCategory();
    fixture.detectChanges();

    expect(cmp.customCategories().some((c) => c.id === 'financas-pessoais')).toBe(true);
    expect(cmp.categoryLabel('financas-pessoais')).toBe('Finanças Pessoais');
  });
});
