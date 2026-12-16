import { describe, expect, it } from 'vitest';
import {
  buildInitialValues,
  extractTemplateVariables,
  getMissingVariables,
  parseImportedStickersJson,
  renderPromptTemplate,
} from './prompt-sticker.engine';

describe('prompt-sticker.engine', () => {
  it('extracts text, default, and choice variables without duplicates', () => {
    const template =
      'Quero aprender {{tema}} no nível {{nivel=Iniciante|Intermediário|Avançado}} com foco {{foco=Prático}}. Foque em {{tema}}.';
    const vars = extractTemplateVariables(template);

    expect(vars).toHaveLength(3);
    expect(vars[0]).toEqual({ key: 'tema', label: 'Tema', defaultValue: '', options: [] });
    expect(vars[1]).toEqual({
      key: 'nivel',
      label: 'Nivel',
      defaultValue: 'Iniciante',
      options: ['Iniciante', 'Intermediário', 'Avançado'],
    });
    expect(vars[2]).toEqual({
      key: 'foco',
      label: 'Foco',
      defaultValue: 'Prático',
      options: [],
    });
  });

  it('renders templates with filled values and reports missing fields', () => {
    const template = 'Estudar {{tema}} ({{nivel=Iniciante|Avançado}})';
    const vars = extractTemplateVariables(template);
    const initial = buildInitialValues(vars);

    expect(getMissingVariables(vars, initial)).toEqual(['Tema']);
    expect(renderPromptTemplate(template, initial)).toBe('Estudar [tema] (Iniciante)');

    const filled = { ...initial, tema: 'Matemática básica', nivel: 'Avançado' };
    expect(getMissingVariables(vars, filled)).toEqual([]);
    expect(renderPromptTemplate(template, filled)).toBe('Estudar Matemática básica (Avançado)');
  });

  it('validates imported stickers JSON', () => {
    const valid = parseImportedStickersJson(
      JSON.stringify([
        {
          title: 'Meu Prompt',
          summary: 'Resumo',
          category: 'estudos',
          color: 'amber',
          template: 'Explique {{tema}}',
          tags: ['estudo'],
        },
      ]),
    );
    expect(valid).toHaveLength(1);
    expect(valid[0].isPreset).toBe(false);
    expect(valid[0].color).toBe('amber');

    expect(() => parseImportedStickersJson('{}')).toThrow();
    expect(() => parseImportedStickersJson('[]')).toThrow();
  });
});
