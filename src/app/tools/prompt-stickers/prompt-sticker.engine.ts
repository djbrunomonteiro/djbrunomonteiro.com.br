export type StickerCategory = string;
export type StickerColor = 'cyan' | 'emerald' | 'amber' | 'violet' | 'rose';

export interface CategoryOption {
  readonly id: string;
  readonly label: string;
  readonly isCustom?: boolean;
}

export function slugifyCategory(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface PromptSticker {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly category: StickerCategory;
  readonly color: StickerColor;
  readonly template: string;
  readonly tags: readonly string[];
  readonly isPreset?: boolean;
}

export interface TemplateVariable {
  readonly key: string;
  readonly label: string;
  readonly defaultValue: string;
  readonly options: readonly string[];
}

const TOKEN_REGEX = /\{\{\s*([^}]+?)\s*\}\}/g;

function formatLabel(rawKey: string): string {
  const cleaned = rawKey.trim().replace(/[_-]+/g, ' ');
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function parseToken(rawInner: string): TemplateVariable | null {
  const eqIndex = rawInner.indexOf('=');
  if (eqIndex === -1) {
    const key = rawInner.trim();
    if (!key) return null;
    return {
      key,
      label: formatLabel(key),
      defaultValue: '',
      options: [],
    };
  }

  const key = rawInner.slice(0, eqIndex).trim();
  const rhs = rawInner.slice(eqIndex + 1).trim();
  if (!key) return null;

  if (rhs.includes('|')) {
    const options = rhs
      .split('|')
      .map((opt) => opt.trim())
      .filter(Boolean);
    return {
      key,
      label: formatLabel(key),
      defaultValue: options[0] ?? '',
      options,
    };
  }

  return {
    key,
    label: formatLabel(key),
    defaultValue: rhs,
    options: [],
  };
}

/**
 * Extracts unique variables in order of first appearance from a prompt template.
 * Supports:
 * - {{tema}} -> free text
 * - {{foco=Prático}} -> free text with default
 * - {{nivel=Iniciante|Intermediário|Avançado}} -> selectable options
 */
export function extractTemplateVariables(template: string): TemplateVariable[] {
  const result: TemplateVariable[] = [];
  const seen = new Map<string, number>();

  for (const match of template.matchAll(TOKEN_REGEX)) {
    const parsed = parseToken(match[1]);
    if (!parsed) continue;

    const existingIdx = seen.get(parsed.key);
    if (existingIdx === undefined) {
      seen.set(parsed.key, result.length);
      result.push(parsed);
    } else if (
      result[existingIdx].options.length === 0 &&
      parsed.options.length > 0
    ) {
      // Upgrade plain reference if a later token defines options
      result[existingIdx] = parsed;
    }
  }

  return result;
}

export function buildInitialValues(
  variables: readonly TemplateVariable[],
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const v of variables) {
    values[v.key] = v.defaultValue;
  }
  return values;
}

export function renderPromptTemplate(
  template: string,
  values: Readonly<Record<string, string>>,
): string {
  return template.replace(TOKEN_REGEX, (_full, inner: string) => {
    const parsed = parseToken(inner);
    if (!parsed) return '';
    const value = (values[parsed.key] ?? parsed.defaultValue ?? '').trim();
    return value || `[${parsed.key}]`;
  });
}

export function getMissingVariables(
  variables: readonly TemplateVariable[],
  values: Readonly<Record<string, string>>,
): string[] {
  return variables
    .filter((v) => !(values[v.key] ?? '').trim())
    .map((v) => v.label);
}

export function parseImportedStickersJson(jsonText: string): PromptSticker[] {
  const raw: unknown = JSON.parse(jsonText);
  if (!Array.isArray(raw)) {
    throw new Error('O arquivo JSON deve conter uma lista de stickers.');
  }

  const validColors = new Set<StickerColor>([
    'cyan',
    'emerald',
    'amber',
    'violet',
    'rose',
  ]);

  const parsed: PromptSticker[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj['title'] === 'string' ? obj['title'].trim() : '';
    const template = typeof obj['template'] === 'string' ? obj['template'].trim() : '';
    if (!title || !template) continue;

    const rawCat = typeof obj['category'] === 'string' ? obj['category'].trim() : '';
    const category = rawCat || 'produtividade';
    const color = validColors.has(obj['color'] as StickerColor)
      ? (obj['color'] as StickerColor)
      : 'cyan';
    const summary =
      typeof obj['summary'] === 'string' && obj['summary'].trim()
        ? obj['summary'].trim()
        : 'Sticker personalizado';
    const tags = Array.isArray(obj['tags'])
      ? obj['tags'].filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [];

    parsed.push({
      id:
        typeof obj['id'] === 'string' && obj['id'].trim()
          ? obj['id'].trim()
          : `custom-${crypto.randomUUID().slice(0, 8)}`,
      title,
      summary,
      category,
      color,
      template,
      tags,
      isPreset: false,
    });
  }

  if (parsed.length === 0) {
    throw new Error('Nenhum sticker válido encontrado no JSON.');
  }

  return parsed;
}
