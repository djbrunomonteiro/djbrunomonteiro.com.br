import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ToolShellComponent } from '../shared/tool-shell/tool-shell.component';
import { downloadBlob } from '../shared/download.util';
import {
  CategoryOption,
  PromptSticker,
  StickerCategory,
  StickerColor,
  buildInitialValues,
  extractTemplateVariables,
  getMissingVariables,
  parseImportedStickersJson,
  renderPromptTemplate,
  slugifyCategory,
} from './prompt-sticker.engine';
import {
  PRESET_STICKERS,
  STICKER_CATEGORIES,
  STICKER_COLORS,
} from './prompt-sticker.presets';

const STORAGE_CUSTOM_KEY = 'bm.prompt-stickers.custom.v1';
const STORAGE_PINS_KEY = 'bm.prompt-stickers.pins.v1';
const STORAGE_CATEGORIES_KEY = 'bm.prompt-stickers.categories.v1';

type CategoryFilter = StickerCategory | 'all' | 'pinned';
type ModalMode = 'closed' | 'use' | 'edit';

const MULTILINE_KEYS = new Set([
  'codigo',
  'conteudo',
  'rascunho',
  'erro',
  'texto',
  'relato',
  'mensagem_cliente',
  'explicacao_tecnica',
  'pedido_cliente',
  'solucao_aplicada',
]);

@Component({
  selector: 'app-prompt-stickers-page',
  imports: [ToolShellComponent],
  templateUrl: './prompt-stickers-page.component.html',
  styleUrl: './prompt-stickers-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class PromptStickersPageComponent {
  readonly baseCategories: readonly CategoryOption[] = STICKER_CATEGORIES;
  readonly colors = STICKER_COLORS;

  readonly customCategories = signal<readonly CategoryOption[]>(this.loadCustomCategories());
  readonly addingCategory = signal(false);
  readonly newCategoryName = signal('');
  readonly editorAddingCategory = signal(false);
  readonly editorNewCategoryName = signal('');

  readonly customStickers = signal<readonly PromptSticker[]>(this.loadCustomStickers());
  readonly pinnedIds = signal<ReadonlySet<string>>(this.loadPinnedIds());

  readonly allCategories = computed<readonly CategoryOption[]>(() => [
    ...this.baseCategories,
    ...this.customCategories(),
  ]);

  readonly selectableCategories = computed<readonly CategoryOption[]>(() =>
    this.allCategories().filter((c) => c.id !== 'all'),
  );

  readonly categoryFilter = signal<CategoryFilter>('all');
  readonly searchQuery = signal('');

  readonly modalMode = signal<ModalMode>('closed');
  readonly activeStickerId = signal<string>(PRESET_STICKERS[0].id);
  readonly fieldValues = signal<Record<string, string>>(
    buildInitialValues(extractTemplateVariables(PRESET_STICKERS[0].template)),
  );

  // Editor form state
  readonly editingId = signal<string | null>(null);
  readonly draftTitle = signal('');
  readonly draftSummary = signal('');
  readonly draftCategory = signal<StickerCategory>('estudos');
  readonly draftColor = signal<StickerColor>('cyan');
  readonly draftTags = signal('');
  readonly draftTemplate = signal('');

  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly allStickers = computed<readonly PromptSticker[]>(() => [
    ...this.customStickers(),
    ...PRESET_STICKERS,
  ]);

  readonly filteredStickers = computed<readonly PromptSticker[]>(() => {
    const filter = this.categoryFilter();
    const q = this.searchQuery().trim().toLowerCase();
    const pins = this.pinnedIds();

    const list = this.allStickers().filter((sticker) => {
      if (filter === 'pinned' && !pins.has(sticker.id)) return false;
      if (filter !== 'all' && filter !== 'pinned' && sticker.category !== filter) return false;
      if (!q) return true;
      const haystack = `${sticker.title} ${sticker.summary} ${sticker.tags.join(' ')} ${sticker.template}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      const aPinned = pins.has(a.id) ? 1 : 0;
      const bPinned = pins.has(b.id) ? 1 : 0;
      return bPinned - aPinned;
    });
  });

  readonly activeSticker = computed<PromptSticker | null>(() => {
    const id = this.activeStickerId();
    return this.allStickers().find((s) => s.id === id) ?? this.allStickers()[0] ?? null;
  });

  readonly activeVariables = computed(() => {
    const sticker = this.activeSticker();
    return sticker ? extractTemplateVariables(sticker.template) : [];
  });

  readonly renderedPrompt = computed(() => {
    const sticker = this.activeSticker();
    if (!sticker) return '';
    return renderPromptTemplate(sticker.template, this.fieldValues());
  });

  readonly missingFields = computed(() =>
    getMissingVariables(this.activeVariables(), this.fieldValues()),
  );

  readonly draftDetectedVariables = computed(() =>
    extractTemplateVariables(this.draftTemplate()),
  );

  onEscape(): void {
    if (this.modalMode() !== 'closed') {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.modalMode.set('closed');
    this.error.set(null);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  setCategoryFilter(filter: CategoryFilter): void {
    this.categoryFilter.set(filter);
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  selectSticker(sticker: PromptSticker): void {
    this.activeStickerId.set(sticker.id);
    this.fieldValues.set(buildInitialValues(extractTemplateVariables(sticker.template)));
    this.modalMode.set('use');
    this.error.set(null);
    this.notice.set(null);
  }

  togglePin(stickerId: string, event: Event): void {
    event.stopPropagation();
    const next = new Set(this.pinnedIds());
    if (next.has(stickerId)) {
      next.delete(stickerId);
    } else {
      next.add(stickerId);
    }
    this.pinnedIds.set(next);
    this.savePinnedIds(next);
  }

  setFieldValue(key: string, value: string): void {
    this.fieldValues.update((prev) => ({ ...prev, [key]: value }));
  }

  onFieldInput(key: string, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.setFieldValue(key, value);
  }

  resetFields(): void {
    this.fieldValues.set(buildInitialValues(this.activeVariables()));
  }

  isMultilineField(key: string): boolean {
    return MULTILINE_KEYS.has(key.toLowerCase());
  }

  variableCount(sticker: PromptSticker): number {
    return extractTemplateVariables(sticker.template).length;
  }

  categoryLabel(category: StickerCategory): string {
    return this.allCategories().find((c) => c.id === category)?.label ?? category;
  }

  openAddCategory(): void {
    this.addingCategory.set(true);
    this.newCategoryName.set('');
  }

  cancelAddCategory(): void {
    this.addingCategory.set(false);
    this.newCategoryName.set('');
  }

  onNewCategoryInput(event: Event): void {
    this.newCategoryName.set((event.target as HTMLInputElement).value);
  }

  confirmAddCategory(): void {
    const created = this.createCategory(this.newCategoryName());
    if (created) {
      this.addingCategory.set(false);
      this.newCategoryName.set('');
      this.categoryFilter.set(created.id);
    }
  }

  onEditorNewCategoryInput(event: Event): void {
    this.editorNewCategoryName.set((event.target as HTMLInputElement).value);
  }

  confirmEditorAddCategory(): void {
    const created = this.createCategory(this.editorNewCategoryName());
    if (created) {
      this.draftCategory.set(created.id);
      this.editorAddingCategory.set(false);
      this.editorNewCategoryName.set('');
    }
  }

  removeCustomCategory(catId: string, event: Event): void {
    event.stopPropagation();
    const next = this.customCategories().filter((c) => c.id !== catId);
    this.customCategories.set(next);
    this.saveCustomCategories(next);
    if (this.categoryFilter() === catId) {
      this.categoryFilter.set('all');
    }
    this.notice.set('Categoria removida.');
  }

  private createCategory(rawName: string): CategoryOption | null {
    const label = rawName.trim();
    const id = slugifyCategory(label);
    if (!label || !id) {
      this.error.set('Informe um nome válido para a categoria.');
      return null;
    }
    const existing = this.allCategories().find((c) => c.id === id);
    if (existing) {
      this.error.set(`A categoria "${existing.label}" já existe.`);
      return existing;
    }

    const option: CategoryOption = { id, label, isCustom: true };
    const next = [...this.customCategories(), option];
    this.customCategories.set(next);
    this.saveCustomCategories(next);
    this.error.set(null);
    this.notice.set(`Categoria "${label}" criada!`);
    return option;
  }

  async copyActivePrompt(): Promise<void> {
    const prompt = this.renderedPrompt();
    if (!prompt) return;
    await navigator.clipboard.writeText(prompt);
    this.notice.set('Prompt copiado! Agora é só colar (Ctrl+V) no seu agente.');
  }

  async openInAgent(agent: 'chatgpt' | 'claude' | 'gemini'): Promise<void> {
    const prompt = this.renderedPrompt();
    if (!prompt) return;

    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // Clipboard may be unavailable in restricted contexts; continue opening tab
    }

    const encoded = encodeURIComponent(prompt);
    if (agent === 'chatgpt') {
      window.open(`https://chatgpt.com/?q=${encoded}`, '_blank', 'noopener,noreferrer');
      this.notice.set('Prompt copiado e aberto no ChatGPT.');
    } else if (agent === 'claude') {
      window.open(`https://claude.ai/new?q=${encoded}`, '_blank', 'noopener,noreferrer');
      this.notice.set('Prompt copiado e aberto no Claude.');
    } else {
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
      this.notice.set('Prompt copiado! Cole (Ctrl+V) no Gemini que acabou de abrir.');
    }
  }

  // --- Create / Edit / Duplicate / Delete ---
  startCreate(): void {
    this.editingId.set(null);
    this.draftTitle.set('');
    this.draftSummary.set('');
    this.draftCategory.set('estudos');
    this.draftColor.set('cyan');
    this.draftTags.set('');
    this.draftTemplate.set(
      'Atue como um especialista em {{tema}}.\n\nNível: {{nivel=Iniciante|Intermediário|Avançado}}\nObjetivo: {{objetivo=Aprender na prática}}\n\nMe ajude a...',
    );
    this.modalMode.set('edit');
    this.error.set(null);
    this.notice.set(null);
  }

  startEdit(sticker: PromptSticker, event?: Event): void {
    event?.stopPropagation();
    this.editingId.set(sticker.isPreset ? null : sticker.id);
    this.draftTitle.set(sticker.isPreset ? `${sticker.title} (meu)` : sticker.title);
    this.draftSummary.set(sticker.summary);
    this.draftCategory.set(sticker.category);
    this.draftColor.set(sticker.color);
    this.draftTags.set(sticker.tags.join(', '));
    this.draftTemplate.set(sticker.template);
    this.modalMode.set('edit');
    this.error.set(null);
    this.notice.set(null);
  }

  cancelEdit(): void {
    this.closeModal();
  }

  saveDraft(): void {
    const title = this.draftTitle().trim();
    const template = this.draftTemplate().trim();
    if (!title) {
      this.error.set('Informe um título para o sticker.');
      return;
    }
    if (!template) {
      this.error.set('Escreva o texto do prompt.');
      return;
    }

    const tags = this.draftTags()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const existingId = this.editingId();
    const id = existingId ?? `custom-${Date.now().toString(36)}`;
    const sticker: PromptSticker = {
      id,
      title,
      summary: this.draftSummary().trim() || 'Sticker personalizado para o dia a dia.',
      category: this.draftCategory(),
      color: this.draftColor(),
      template,
      tags,
      isPreset: false,
    };

    const nextList = existingId
      ? this.customStickers().map((s) => (s.id === existingId ? sticker : s))
      : [sticker, ...this.customStickers()];

    this.customStickers.set(nextList);
    this.saveCustomStickers(nextList);
    this.selectSticker(sticker);
    this.notice.set(existingId ? 'Sticker atualizado!' : 'Novo sticker salvo no navegador!');
  }

  deleteCustomSticker(sticker: PromptSticker): void {
    if (sticker.isPreset) return;
    const nextList = this.customStickers().filter((s) => s.id !== sticker.id);
    this.customStickers.set(nextList);
    this.saveCustomStickers(nextList);

    const fallback = this.allStickers()[0];
    if (fallback) {
      this.activeStickerId.set(fallback.id);
      this.fieldValues.set(buildInitialValues(extractTemplateVariables(fallback.template)));
    }
    this.closeModal();
    this.notice.set(`Sticker "${sticker.title}" removido.`);
  }

  exportCustomJson(): void {
    const list = this.customStickers();
    if (list.length === 0) {
      this.error.set('Você ainda não criou stickers personalizados para exportar.');
      return;
    }
    const blob = new Blob([JSON.stringify(list, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    downloadBlob(blob, 'meus-stickers-prompts.json');
    this.notice.set(`${list.length} sticker(s) exportado(s) em JSON.`);
  }

  async onImportJsonSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.error.set(null);
    try {
      const text = await file.text();
      const imported = parseImportedStickersJson(text);
      const existingIds = new Set(this.customStickers().map((s) => s.id));
      const merged = [
        ...imported.filter((s) => !existingIds.has(s.id)),
        ...this.customStickers(),
      ];
      this.customStickers.set(merged);
      this.saveCustomStickers(merged);
      this.ensureImportedCategories(imported);
      this.notice.set(`${imported.length} sticker(s) importado(s) com sucesso.`);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao importar JSON.');
    }
  }

  // Editor bindings
  onDraftTitle(event: Event): void {
    this.draftTitle.set((event.target as HTMLInputElement).value);
  }
  onDraftSummary(event: Event): void {
    this.draftSummary.set((event.target as HTMLInputElement).value);
  }
  onDraftCategory(event: Event): void {
    this.draftCategory.set((event.target as HTMLSelectElement).value as StickerCategory);
  }
  onDraftTags(event: Event): void {
    this.draftTags.set((event.target as HTMLInputElement).value);
  }
  onDraftTemplate(event: Event): void {
    this.draftTemplate.set((event.target as HTMLTextAreaElement).value);
  }

  private loadCustomStickers(): PromptSticker[] {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      if (!raw) return [];
      return parseImportedStickersJson(raw);
    } catch {
      return [];
    }
  }

  private saveCustomStickers(list: readonly PromptSticker[]): void {
    try {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadPinnedIds(): Set<string> {
    try {
      const raw = localStorage.getItem(STORAGE_PINS_KEY);
      if (!raw) return new Set(['preset-estudo-imersivo']);
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
        : new Set();
    } catch {
      return new Set(['preset-estudo-imersivo']);
    }
  }

  private ensureImportedCategories(imported: readonly PromptSticker[]): void {
    const known = new Set(this.allCategories().map((c) => c.id));
    const added: CategoryOption[] = [];
    for (const s of imported) {
      if (!known.has(s.category)) {
        known.add(s.category);
        const label = s.category.charAt(0).toUpperCase() + s.category.slice(1).replace(/-/g, ' ');
        added.push({ id: s.category, label, isCustom: true });
      }
    }
    if (added.length > 0) {
      const next = [...this.customCategories(), ...added];
      this.customCategories.set(next);
      this.saveCustomCategories(next);
    }
  }

  private loadCustomCategories(): CategoryOption[] {
    try {
      const raw = localStorage.getItem(STORAGE_CATEGORIES_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (c): c is { id: string; label: string } =>
            !!c && typeof c === 'object' && typeof c.id === 'string' && typeof c.label === 'string',
        )
        .map((c) => ({ id: c.id, label: c.label, isCustom: true }));
    } catch {
      return [];
    }
  }

  private saveCustomCategories(list: readonly CategoryOption[]): void {
    try {
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage errors
    }
  }

  private savePinnedIds(pins: ReadonlySet<string>): void {
    try {
      localStorage.setItem(STORAGE_PINS_KEY, JSON.stringify([...pins]));
    } catch {
      // Ignore storage errors
    }
  }
}
