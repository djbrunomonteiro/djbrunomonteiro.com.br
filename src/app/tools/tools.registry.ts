export type ToolCategory = 'all' | 'pdf' | 'audio' | 'planilhas' | 'prompts' | 'imagens' | 'estudos';

export interface ToolDefinition {
  readonly slug: 'pdf' | 'audio' | 'planilhas-iso' | 'stickers-prompts' | 'imagens' | 'acervo';
  readonly route: string;
  readonly category: Exclude<ToolCategory, 'all'>;
  readonly categoryLabel: string;
  readonly icon: string;
  readonly name: string;
  readonly description: string;
  readonly highlights: readonly string[];
}

export const TOOLS_REGISTRY: readonly ToolDefinition[] = [
  {
    slug: 'pdf',
    route: '/ferramentas/pdf',
    category: 'pdf',
    categoryLabel: 'PDF',
    icon: '▤',
    name: 'Estúdio de PDF',
    description:
      'Converta imagens em PDF, exporte páginas como imagem, junte arquivos, divida, rotacione e extraia texto.',
    highlights: ['Imagens → PDF', 'PDF → PNG/JPG/WebP', 'Juntar e dividir', 'Extrair texto'],
  },
  {
    slug: 'imagens',
    route: '/ferramentas/imagens',
    category: 'imagens',
    categoryLabel: 'Imagens',
    icon: '◫',
    name: 'Estúdio de Imagens',
    description:
      'Corte fotos visualmente, gire, redimensione, comprima e converta em lote entre WebP, JPEG e PNG.',
    highlights: ['Corte visual', 'Proporções 1:1 / 16:9', 'Comprimir em lote', 'WebP / JPG / PNG'],
  },
  {
    slug: 'audio',
    route: '/ferramentas/audio',
    category: 'audio',
    categoryLabel: 'Áudio',
    icon: '▥',
    name: 'Conversor de Áudio',
    description:
      'Converta faixas em lote para MP3 (até 320 kbps) ou WAV (16/24-bit), com sample rate, mono/estéreo e normalização.',
    highlights: ['MP3 até 320 kbps', 'WAV 16/24-bit', 'Conversão em lote', 'Normalizar pico'],
  },
  {
    slug: 'planilhas-iso',
    route: '/ferramentas/planilhas-iso',
    category: 'planilhas',
    categoryLabel: 'Planilhas',
    icon: '▦',
    name: 'Datas em Planilhas → ISO',
    description:
      'Padronize datas em planilhas (.xlsx, .csv ou coladas) para ISO 8601 com detecção automática de colunas.',
    highlights: ['XLSX, CSV e colar', 'Detecção automática', 'BR, US e serial Excel', 'Exporta XLSX/CSV'],
  },
  {
    slug: 'stickers-prompts',
    route: '/ferramentas/stickers-prompts',
    category: 'prompts',
    categoryLabel: 'IA & Prompts',
    icon: '✦',
    name: 'Stickers de Prompts',
    description:
      'Mural de prompts reutilizáveis com variáveis inteligentes, presets prontos, favoritos e cópia em 1 clique.',
    highlights: ['Variáveis {{campo}}', 'Presets curados', 'Favoritos e backup JSON', 'ChatGPT / Claude / Gemini'],
  },
  {
    slug: 'acervo',
    route: '/ferramentas/acervo',
    category: 'estudos',
    categoryLabel: 'Conhecimento',
    icon: '◈',
    name: 'Acervo de Conhecimento',
    description:
      'Agregador de acervos gratuitos de livros, e-books e cursos com busca, filtros, favoritos e links personalizados.',
    highlights: ['Livros e cursos grátis', 'Busca e filtros', 'Favoritos', 'Adicionar links'],
  },
];

export const TOOL_CATEGORIES: readonly { id: ToolCategory; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pdf', label: 'PDF' },
  { id: 'imagens', label: 'Imagens' },
  { id: 'audio', label: 'Áudio' },
  { id: 'planilhas', label: 'Planilhas' },
  { id: 'prompts', label: 'IA & Prompts' },
  { id: 'estudos', label: 'Conhecimento' },
];
