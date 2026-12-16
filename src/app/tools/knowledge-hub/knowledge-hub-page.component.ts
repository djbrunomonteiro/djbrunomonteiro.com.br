import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ToolShellComponent } from '../shared/tool-shell/tool-shell.component';
import { downloadBlob } from '../shared/download.util';
import {
  BASE_KNOWLEDGE_CATEGORIES,
  KNOWLEDGE_KINDS,
  KnowledgeCategory,
  KnowledgeResource,
  PRESET_KNOWLEDGE_RESOURCES,
  ResourceKind,
  extractHostname,
  normalizeHttpUrl,
  parseImportedResourcesJson,
  slugifyKnowledgeCategory,
} from './knowledge-hub.data';

const STORAGE_CUSTOM_KEY = 'bm.knowledge-hub.custom.v1';
const STORAGE_PINS_KEY = 'bm.knowledge-hub.pins.v1';
const STORAGE_CATEGORIES_KEY = 'bm.knowledge-hub.categories.v1';

type CategoryFilter = string;

@Component({
  selector: 'app-knowledge-hub-page',
  imports: [ToolShellComponent],
  templateUrl: './knowledge-hub-page.component.html',
  styleUrl: './knowledge-hub-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class KnowledgeHubPageComponent {
  readonly baseCategories = BASE_KNOWLEDGE_CATEGORIES;
  readonly kinds = KNOWLEDGE_KINDS;

  readonly customCategories = signal<readonly KnowledgeCategory[]>(this.loadCustomCategories());
  readonly customResources = signal<readonly KnowledgeResource[]>(this.loadCustomResources());
  readonly pinnedIds = signal<ReadonlySet<string>>(this.loadPinnedIds());

  readonly searchQuery = signal('');
  readonly categoryFilter = signal<CategoryFilter>('all');
  readonly kindFilter = signal<ResourceKind | 'all'>('all');

  readonly addingCategory = signal(false);
  readonly newCategoryName = signal('');
  readonly editorAddingCategory = signal(false);
  readonly editorNewCategoryName = signal('');

  readonly modalOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly draftTitle = signal('');
  readonly draftSource = signal('');
  readonly draftUrl = signal('');
  readonly draftDescription = signal('');
  readonly draftCategory = signal('desenvolvimento');
  readonly draftKind = signal<ResourceKind>('ebooks');
  readonly draftTags = signal('');

  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly allCategories = computed<readonly KnowledgeCategory[]>(() => [
    ...this.baseCategories,
    ...this.customCategories(),
  ]);

  readonly selectableCategories = computed<readonly KnowledgeCategory[]>(() =>
    this.allCategories().filter((c) => c.id !== 'all'),
  );

  readonly allResources = computed<readonly KnowledgeResource[]>(() => [
    ...this.customResources(),
    ...PRESET_KNOWLEDGE_RESOURCES,
  ]);

  readonly filteredResources = computed<readonly KnowledgeResource[]>(() => {
    const cat = this.categoryFilter();
    const kind = this.kindFilter();
    const q = this.searchQuery().trim().toLowerCase();
    const pins = this.pinnedIds();

    const list = this.allResources().filter((item) => {
      if (cat === 'pinned' && !pins.has(item.id)) return false;
      if (cat !== 'all' && cat !== 'pinned' && item.category !== cat) return false;
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.source} ${item.description} ${item.tags.join(' ')} ${item.url}`.toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      const aPin = pins.has(a.id) ? 1 : 0;
      const bPin = pins.has(b.id) ? 1 : 0;
      return bPin - aPin;
    });
  });

  onEscape(): void {
    if (this.modalOpen()) {
      this.closeModal();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  setCategoryFilter(cat: CategoryFilter): void {
    this.categoryFilter.set(cat);
  }

  onKindFilterChange(event: Event): void {
    this.kindFilter.set((event.target as HTMLSelectElement).value as ResourceKind | 'all');
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  togglePin(id: string, event: Event): void {
    event.stopPropagation();
    const next = new Set(this.pinnedIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.pinnedIds.set(next);
    this.savePinnedIds(next);
  }

  async copyLink(resource: KnowledgeResource): Promise<void> {
    await navigator.clipboard.writeText(resource.url);
    this.notice.set(`Link de "${resource.source}" copiado!`);
  }

  hostname(url: string): string {
    return extractHostname(url);
  }

  categoryLabel(id: string): string {
    return this.allCategories().find((c) => c.id === id)?.label ?? id;
  }

  kindLabel(kind: ResourceKind): string {
    return this.kinds.find((k) => k.id === kind)?.label ?? kind;
  }

  // --- Categories ---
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

  private createCategory(rawName: string): KnowledgeCategory | null {
    const label = rawName.trim();
    const id = slugifyKnowledgeCategory(label);
    if (!label || !id) {
      this.error.set('Informe um nome válido para a categoria.');
      return null;
    }
    const existing = this.allCategories().find((c) => c.id === id);
    if (existing) {
      this.error.set(`A categoria "${existing.label}" já existe.`);
      return existing;
    }

    const option: KnowledgeCategory = { id, label, isCustom: true };
    const next = [...this.customCategories(), option];
    this.customCategories.set(next);
    this.saveCustomCategories(next);
    this.error.set(null);
    this.notice.set(`Categoria "${label}" criada!`);
    return option;
  }

  // --- Create / Edit / Delete ---
  startCreate(): void {
    this.editingId.set(null);
    this.draftTitle.set('');
    this.draftSource.set('');
    this.draftUrl.set('');
    this.draftDescription.set('');
    this.draftCategory.set('desenvolvimento');
    this.draftKind.set('ebooks');
    this.draftTags.set('');
    this.editorAddingCategory.set(false);
    this.error.set(null);
    this.notice.set(null);
    this.modalOpen.set(true);
  }

  startEdit(resource: KnowledgeResource): void {
    if (resource.isPreset) return;
    this.editingId.set(resource.id);
    this.draftTitle.set(resource.title);
    this.draftSource.set(resource.source);
    this.draftUrl.set(resource.url);
    this.draftDescription.set(resource.description);
    this.draftCategory.set(resource.category);
    this.draftKind.set(resource.kind);
    this.draftTags.set(resource.tags.join(', '));
    this.editorAddingCategory.set(false);
    this.error.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.error.set(null);
  }

  saveDraft(): void {
    const title = this.draftTitle().trim();
    const normalizedUrl = normalizeHttpUrl(this.draftUrl());
    if (!title) {
      this.error.set('Informe um título para o link/acervo.');
      return;
    }
    if (!normalizedUrl) {
      this.error.set('Informe uma URL válida (ex: https://...).');
      return;
    }

    const source = this.draftSource().trim() || extractHostname(normalizedUrl);
    const description =
      this.draftDescription().trim() || 'Acervo gratuito salvo para consulta rápida.';
    const tags = this.draftTags()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const existingId = this.editingId();
    const item: KnowledgeResource = {
      id: existingId ?? `res-${Date.now().toString(36)}`,
      title,
      source,
      url: normalizedUrl,
      description,
      category: this.draftCategory(),
      kind: this.draftKind(),
      tags,
      isPreset: false,
    };

    const next = existingId
      ? this.customResources().map((r) => (r.id === existingId ? item : r))
      : [item, ...this.customResources()];

    this.customResources.set(next);
    this.saveCustomResources(next);
    this.closeModal();
    this.notice.set(existingId ? 'Link atualizado!' : `"${title}" adicionado ao acervo!`);
  }

  deleteCustomResource(resource: KnowledgeResource): void {
    if (resource.isPreset) return;
    const next = this.customResources().filter((r) => r.id !== resource.id);
    this.customResources.set(next);
    this.saveCustomResources(next);
    this.closeModal();
    this.notice.set(`"${resource.title}" removido.`);
  }

  exportCustomJson(): void {
    const list = this.customResources();
    if (list.length === 0) {
      this.error.set('Você ainda não adicionou links personalizados para exportar.');
      return;
    }
    const blob = new Blob([JSON.stringify(list, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    downloadBlob(blob, 'meu-acervo-conhecimento.json');
    this.notice.set(`${list.length} link(s) exportado(s) em JSON.`);
  }

  async onImportJsonSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.error.set(null);
    try {
      const imported = parseImportedResourcesJson(await file.text());
      const existingUrls = new Set(this.customResources().map((r) => r.url));
      const merged = [
        ...imported.filter((r) => !existingUrls.has(r.url)),
        ...this.customResources(),
      ];
      this.customResources.set(merged);
      this.saveCustomResources(merged);
      this.notice.set(`${imported.length} link(s) importado(s) com sucesso.`);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Erro ao importar JSON.');
    }
  }

  // Form bindings
  onDraftTitle(e: Event): void {
    this.draftTitle.set((e.target as HTMLInputElement).value);
  }
  onDraftSource(e: Event): void {
    this.draftSource.set((e.target as HTMLInputElement).value);
  }
  onDraftUrl(e: Event): void {
    this.draftUrl.set((e.target as HTMLInputElement).value);
  }
  onDraftDescription(e: Event): void {
    this.draftDescription.set((e.target as HTMLTextAreaElement).value);
  }
  onDraftCategory(e: Event): void {
    this.draftCategory.set((e.target as HTMLSelectElement).value);
  }
  onDraftKind(e: Event): void {
    this.draftKind.set((e.target as HTMLSelectElement).value as ResourceKind);
  }
  onDraftTags(e: Event): void {
    this.draftTags.set((e.target as HTMLInputElement).value);
  }

  private loadCustomResources(): KnowledgeResource[] {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      return raw ? parseImportedResourcesJson(raw) : [];
    } catch {
      return [];
    }
  }

  private saveCustomResources(list: readonly KnowledgeResource[]): void {
    try {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  private loadPinnedIds(): Set<string> {
    try {
      const raw = localStorage.getItem(STORAGE_PINS_KEY);
      if (!raw) return new Set();
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
        : new Set();
    } catch {
      return new Set();
    }
  }

  private savePinnedIds(pins: ReadonlySet<string>): void {
    try {
      localStorage.setItem(STORAGE_PINS_KEY, JSON.stringify([...pins]));
    } catch {
      // Ignore storage errors
    }
  }

  private loadCustomCategories(): KnowledgeCategory[] {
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

  private saveCustomCategories(list: readonly KnowledgeCategory[]): void {
    try {
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage errors
    }
  }
}
