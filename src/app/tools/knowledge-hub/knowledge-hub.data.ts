export type ResourceKind = 'ebooks' | 'cursos' | 'acervo' | 'artigos';

export interface KnowledgeCategory {
  readonly id: string;
  readonly label: string;
  readonly isCustom?: boolean;
}

export interface KnowledgeResource {
  readonly id: string;
  readonly title: string;
  readonly source: string;
  readonly url: string;
  readonly description: string;
  readonly category: string;
  readonly kind: ResourceKind;
  readonly tags: readonly string[];
  readonly isPreset?: boolean;
}

export const KNOWLEDGE_KINDS: readonly { id: ResourceKind | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos os tipos' },
  { id: 'ebooks', label: 'Livros & E-books' },
  { id: 'cursos', label: 'Cursos' },
  { id: 'acervo', label: 'Acervo / Biblioteca' },
  { id: 'artigos', label: 'Artigos & Guias' },
];

export const BASE_KNOWLEDGE_CATEGORIES: readonly KnowledgeCategory[] = [
  { id: 'all', label: 'Todas' },
  { id: 'idiomas', label: 'Idiomas' },
  { id: 'financas', label: 'Finanças & Investimentos' },
  { id: 'negocios', label: 'Negócios & Liderança' },
  { id: 'desenvolvimento', label: 'Desenvolvimento Pessoal' },
  { id: 'academico', label: 'Acadêmico & Geral' },
  { id: 'tech', label: 'Tecnologia & Dev' },
];

export const PRESET_KNOWLEDGE_RESOURCES: readonly KnowledgeResource[] = [
  {
    id: 'preset-infolivros',
    title: 'Desenvolvimento Pessoal e Autoajuda',
    source: 'InfoLivros',
    url: 'https://infolivros.org/livros-pdf-gratis/superacao-pessoal/desenvolvimento-pessoal/',
    description: 'Coleção gratuita de livros em PDF sobre superação pessoal, hábitos, foco e autoconhecimento.',
    category: 'desenvolvimento',
    kind: 'ebooks',
    tags: ['pdf', 'autoajuda', 'habitos', 'gratis'],
    isPreset: true,
  },
  {
    id: 'preset-sebrae',
    title: 'Vendas, Marketing, Empreendedorismo e Gestão',
    source: 'Sebrae',
    url: 'https://sebrae.com.br/empreendedores/conteudos?class_id=2795',
    description: 'Conteúdos práticos, guias e materiais gratuitos do Sebrae para empreendedores, vendas e gestão de negócios.',
    category: 'negocios',
    kind: 'acervo',
    tags: ['vendas', 'marketing', 'gestao', 'empreendedorismo'],
    isPreset: true,
  },
  {
    id: 'preset-peopledh',
    title: 'Liderança, Produtividade e Comunicação',
    source: 'People DH',
    url: 'https://peopledh.com.br/ebooks/',
    description: 'Biblioteca de e-books focados em liderança, gestão de pessoas, comunicação eficaz e produtividade.',
    category: 'negocios',
    kind: 'ebooks',
    tags: ['lideranca', 'produtividade', 'comunicacao', 'ebooks'],
    isPreset: true,
  },
  {
    id: 'preset-bcb',
    title: 'Educação Financeira e Finanças Pessoais',
    source: 'Banco Central',
    url: 'https://www.bcb.gov.br/cidadaniafinanceira/cidadania_biblioteca',
    description: 'Biblioteca oficial de cidadania financeira do Banco Central com cartilhas, cadernos e guias gratuitos.',
    category: 'financas',
    kind: 'acervo',
    tags: ['financas', 'orcamento', 'educacao-financeira', 'oficial'],
    isPreset: true,
  },
  {
    id: 'preset-cvm',
    title: 'Investimentos e Planejamento Financeiro',
    source: 'CVM',
    url: 'https://www.gov.br/investidor/pt-br/educacional/publicacoes-educacionais/livros-cvm',
    description: 'Livros e publicações educacionais oficiais da CVM sobre mercado de capitais, investimentos e planejamento.',
    category: 'financas',
    kind: 'ebooks',
    tags: ['investimentos', 'planejamento', 'mercado', 'oficial'],
    isPreset: true,
  },
  {
    id: 'preset-enap',
    title: 'Desenvolvimento Pessoal e Profissional',
    source: 'ENAP',
    url: 'https://repositorio.enap.gov.br/',
    description: 'Repositório institucional da Escola Nacional de Administração Pública com materiais, apostilas e cursos.',
    category: 'desenvolvimento',
    kind: 'acervo',
    tags: ['profissional', 'gestao-publica', 'cursos', 'repositorio'],
    isPreset: true,
  },
  {
    id: 'preset-uff',
    title: 'Administração, Psicologia e Outros',
    source: 'Biblioteca Livre UFF',
    url: 'https://bibliotecas.uff.br/ebooks/',
    description: 'Acervo aberto de e-books universitários da UFF abrangendo administração, psicologia e diversas áreas.',
    category: 'academico',
    kind: 'ebooks',
    tags: ['universidade', 'administracao', 'psicologia', 'ebooks'],
    isPreset: true,
  },
  {
    id: 'preset-bibliotecadev',
    title: 'Livros para Desenvolvedores',
    source: 'BibliotecaDev (GitHub)',
    url: 'https://github.com/KAYOKG/BibliotecaDev/tree/main/LivrosDev',
    description: 'Repositório comunitário no GitHub reunindo livros de programação, arquitetura, algoritmos e engenharia de software.',
    category: 'tech',
    kind: 'ebooks',
    tags: ['programacao', 'dev', 'github', 'livros'],
    isPreset: true,
  },
  {
    id: 'preset-kultivi',
    title: 'Cursos Gratuitos de Idiomas',
    source: 'Kultivi',
    url: 'https://kultivi.com/cursos/idiomas/',
    description: 'Cursos completos e gratuitos de inglês, espanhol, francês, italiano, alemão e outros idiomas com certificado.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['idiomas', 'ingles', 'espanhol', 'certificado'],
    isPreset: true,
  },
  {
    id: 'preset-aprendamais-mec',
    title: 'Cursos Gratuitos com Certificado',
    source: 'Aprenda Mais MEC',
    url: 'https://aprendamais.mec.gov.br/',
    description: 'Plataforma oficial do MEC com dezenas de cursos online gratuitos, abertos e com certificado em diversas áreas.',
    category: 'academico',
    kind: 'cursos',
    tags: ['mec', 'certificado', 'cursos', 'oficial'],
    isPreset: true,
  },
  {
    id: 'preset-ifrs-idiomas',
    title: 'Cursos Gratuitos de Idiomas',
    source: 'IFRS',
    url: 'https://moodle.ifrs.edu.br/',
    description: 'Cursos abertos e gratuitos do Instituto Federal do Rio Grande do Sul em inglês, espanhol e outras trilhas.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['ifrs', 'idiomas', 'certificado', 'moodle'],
    isPreset: true,
  },
  {
    id: 'preset-caderno',
    title: 'Cursos Gratuitos de 14 Idiomas em Português',
    source: 'Caderno',
    url: 'https://caderno.org/',
    description: 'Plataforma gratuita em português reunindo cursos estruturados de 14 idiomas diferentes.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['idiomas', 'portugues', 'gratis', 'poliglota'],
    isPreset: true,
  },
  {
    id: 'preset-usp-italiano',
    title: 'Curso Gratuito de Italiano',
    source: 'USP',
    url: 'https://cursosextensao.usp.br/course/view.php?id=131',
    description: 'Curso de extensão gratuito de língua italiana oferecido pela Universidade de São Paulo (USP).',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['italiano', 'usp', 'extensao', 'idiomas'],
    isPreset: true,
  },
  {
    id: 'preset-tv5monde',
    title: 'Aprendizado Gratuito de Francês',
    source: 'TV5MONDE',
    url: 'https://apprendre.tv5monde.com/pt-pt/exercices/premiere-classe',
    description: 'Exercícios interativos, vídeos e trilhas gratuitas da TV5MONDE para aprender francês desde o nível iniciante.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['frances', 'interativo', 'videos', 'idiomas'],
    isPreset: true,
  },
  {
    id: 'preset-minato',
    title: 'Cursos Gratuitos de Japonês',
    source: 'Minato (Japan Foundation)',
    url: 'https://minato-jf.jp/',
    description: 'Plataforma oficial da Fundação Japão com cursos online gratuitos de japonês por nível e prática interativa.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['japones', 'oficial', 'idiomas', 'cursos'],
    isPreset: true,
  },
  {
    id: 'preset-british-council',
    title: 'Aprendizado Gratuito de Inglês',
    source: 'British Council',
    url: 'https://learnenglish.britishcouncil.org/',
    description: 'Lições, gramática, vocabulário, leitura e áudios gratuitos do British Council organizados por nível CEFR.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['ingles', 'listening', 'gramatica', 'idiomas'],
    isPreset: true,
  },
  {
    id: 'preset-ufes-idiomas',
    title: 'Catálogo de Cursos de Idiomas',
    source: 'UFES',
    url: 'https://international.ufes.br/pt-br/pratique-idiomas',
    description: 'Curadoria da Universidade Federal do Espírito Santo com links e recursos gratuitos para praticar diversos idiomas.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['ufes', 'catalogo', 'idiomas', 'universidade'],
    isPreset: true,
  },
  {
    id: 'preset-ifam-idiomas',
    title: 'Catálogo de Cursos Online de Idiomas',
    source: 'IFAM',
    url: 'https://www2.ifam.edu.br/pro-reitorias/extensao/assessoria-internacional/idiomas-online',
    description: 'Seleção oficial do Instituto Federal do Amazonas com cursos online gratuitos de línguas estrangeiras.',
    category: 'idiomas',
    kind: 'cursos',
    tags: ['ifam', 'catalogo', 'idiomas', 'online'],
    isPreset: true,
  },
];

export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function slugifyKnowledgeCategory(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseImportedResourcesJson(jsonText: string): KnowledgeResource[] {
  const raw: unknown = JSON.parse(jsonText);
  if (!Array.isArray(raw)) {
    throw new Error('O arquivo JSON deve conter uma lista de links/recursos.');
  }

  const validKinds = new Set<ResourceKind>(['ebooks', 'cursos', 'acervo', 'artigos']);
  const out: KnowledgeResource[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj['title'] === 'string' ? obj['title'].trim() : '';
    const url = typeof obj['url'] === 'string' ? normalizeHttpUrl(obj['url']) : null;
    if (!title || !url) continue;

    const source =
      typeof obj['source'] === 'string' && obj['source'].trim()
        ? obj['source'].trim()
        : extractHostname(url);
    const description =
      typeof obj['description'] === 'string' && obj['description'].trim()
        ? obj['description'].trim()
        : 'Recurso adicionado manualmente.';
    const category =
      typeof obj['category'] === 'string' && obj['category'].trim()
        ? obj['category'].trim()
        : 'academico';
    const kind = validKinds.has(obj['kind'] as ResourceKind)
      ? (obj['kind'] as ResourceKind)
      : 'acervo';
    const tags = Array.isArray(obj['tags'])
      ? obj['tags'].filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [];

    out.push({
      id:
        typeof obj['id'] === 'string' && obj['id'].trim()
          ? obj['id'].trim()
          : `res-${crypto.randomUUID().slice(0, 8)}`,
      title,
      source,
      url,
      description,
      category,
      kind,
      tags,
      isPreset: false,
    });
  }

  if (out.length === 0) {
    throw new Error('Nenhum link válido encontrado no JSON.');
  }

  return out;
}
