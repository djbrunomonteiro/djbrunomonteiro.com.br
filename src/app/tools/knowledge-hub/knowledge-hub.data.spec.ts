import { describe, expect, it } from 'vitest';
import {
  PRESET_KNOWLEDGE_RESOURCES,
  extractHostname,
  normalizeHttpUrl,
  parseImportedResourcesJson,
} from './knowledge-hub.data';

describe('knowledge-hub.data', () => {
  it('ships all 18 curated knowledge resources with valid https URLs', () => {
    expect(PRESET_KNOWLEDGE_RESOURCES).toHaveLength(18);
    for (const item of PRESET_KNOWLEDGE_RESOURCES) {
      expect(normalizeHttpUrl(item.url)).toBe(item.url);
    }
  });

  it('normalizes URLs and extracts clean hostnames', () => {
    expect(normalizeHttpUrl('bcb.gov.br/cidadania')).toBe('https://bcb.gov.br/cidadania');
    expect(normalizeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(extractHostname('https://www.bcb.gov.br/cidadaniafinanceira')).toBe('bcb.gov.br');
  });

  it('validates imported resources JSON', () => {
    const parsed = parseImportedResourcesJson(
      JSON.stringify([
        {
          title: 'Cursos Gratuitos',
          source: 'Fundação Bradesco',
          url: 'https://www.ev.org.br/',
          category: 'tech',
          kind: 'cursos',
          tags: ['cursos', 'certificado'],
        },
      ]),
    );
    expect(parsed).toHaveLength(1);
    expect(parsed[0].source).toBe('Fundação Bradesco');
    expect(parsed[0].isPreset).toBe(false);

    expect(() => parseImportedResourcesJson('[]')).toThrow();
  });
});
