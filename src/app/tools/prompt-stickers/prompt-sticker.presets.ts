import { PromptSticker, StickerCategory, StickerColor } from './prompt-sticker.engine';

export const STICKER_CATEGORIES: readonly { id: StickerCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'suporte', label: 'Suporte & Clientes' },
  { id: 'estudos', label: 'Estudos' },
  { id: 'dev', label: 'Dev' },
  { id: 'produtividade', label: 'Produtividade' },
  { id: 'musica', label: 'Música & DJ' },
];

export const STICKER_COLORS: readonly { id: StickerColor; label: string }[] = [
  { id: 'cyan', label: 'Ciano' },
  { id: 'emerald', label: 'Esmeralda' },
  { id: 'amber', label: 'Âmbar' },
  { id: 'violet', label: 'Roxo' },
  { id: 'rose', label: 'Rosa' },
];

export const PRESET_STICKERS: readonly PromptSticker[] = [
  {
    id: 'preset-estudo-imersivo',
    title: 'Estudo Dinâmico & Imersivo',
    summary: 'Transforma o agente em um tutor interativo que monta trilha, analogias e desafios práticos.',
    category: 'estudos',
    color: 'cyan',
    tags: ['estudo', 'tutor', 'interativo'],
    isPreset: true,
    template: `Atue como um tutor particular didático, criativo e interativo. Quero aprender sobre: {{tema}}.

Meu perfil agora:
- Nível atual: {{nivel=Iniciante|Intermediário|Avançado}}
- Tempo disponível por sessão: {{tempo=20 minutos|45 minutos|1 hora}}
- Estilo preferido: {{estilo=Exemplos do dia a dia e exercícios|Visual com analogias e resumos|Prático direto ao ponto}}

Estruture meu estudo de forma dinâmica e imersiva seguindo este fluxo:
1. **Mapa rápido**: mostre em 4 a 6 tópicos progressivos o que vamos dominar (do essencial ao aplicado).
2. **Primeira aula agora**: comece apenas pelo Tópico 1, usando linguagem clara, uma analogia memorável e 1 exemplo resolvido passo a passo.
3. **Checkpoint interativo**: ao final do tópico, me faça 2 perguntas curtas (ou 1 mini desafio prático) e aguarde minha resposta antes de avançar.
4. Adapte a velocidade conforme meus acertos e dúvidas.`,
  },
  {
    id: 'preset-feynman',
    title: 'Explicar Simples (Feynman)',
    summary: 'Destrincha qualquer conceito difícil em linguagem simples, analogias e exemplos reais.',
    category: 'estudos',
    color: 'emerald',
    tags: ['conceito', 'analogia', 'clareza'],
    isPreset: true,
    template: `Explique o conceito de "{{conceito}}" usando a técnica de Feynman.

Regras:
- Nível de profundidade: {{profundidade=Como se eu tivesse 12 anos|Explicação prática para adulto|Técnico mas sem jargão desnecessário}}
- Use uma analogia do cotidiano para fixar a ideia central.
- Mostre 1 exemplo concreto de onde isso aparece na prática.
- Liste os 3 erros ou confusões mais comuns de quem está aprendendo isso.
- Termine com 1 pergunta rápida para testar se eu realmente entendi.`,
  },
  {
    id: 'preset-quiz-flashcards',
    title: 'Quiz & Flashcards Ativos',
    summary: 'Gera revisão ativa com perguntas progressivas ou flashcards prontos para estudar.',
    category: 'estudos',
    color: 'violet',
    tags: ['revisao', 'quiz', 'memoria'],
    isPreset: true,
    template: `Crie uma sessão de revisão ativa sobre: {{assunto}}.

Configuração:
- Formato: {{formato=Quiz interativo (1 pergunta por vez)|Lista de 10 flashcards Frente/Verso|Simulado com gabarito comentado no final}}
- Dificuldade: {{dificuldade=Básica|Mista (progressiva)|Difícil / pegadinhas}}

Foque nos pontos que mais caem na prática. Para cada resposta, explique brevemente o "porquê" e dê uma dica de memorização.`,
  },
  {
    id: 'preset-code-review',
    title: 'Code Review Pragmático',
    summary: 'Analisa código buscando bugs, performance, segurança e melhorias reais sem preciosismo.',
    category: 'dev',
    color: 'cyan',
    tags: ['codigo', 'review', 'qualidade'],
    isPreset: true,
    template: `Faça um code review pragmático do código em {{linguagem=TypeScript / Angular|Node.js / NestJS|Python|Outro}} abaixo.

Priorize nesta ordem:
1. Bugs reais, edge cases e vazamentos de memória/estado.
2. Segurança e validação de entrada.
3. Legibilidade, tipagem e performance.

Formato da resposta:
- Separe em **Crítico**, **Recomendado** e **Opcional**.
- Para cada ponto, mostre o trecho corrigido pronto para aplicar.
- Não reescreva o que já está bom.

Código:
\`\`\`
{{codigo}}
\`\`\``,
  },
  {
    id: 'preset-debug',
    title: 'Caçador de Bugs (Debug)',
    summary: 'Ajuda a diagnosticar a causa raiz de um erro com hipóteses ranqueadas e testes rápidos.',
    category: 'dev',
    color: 'rose',
    tags: ['debug', 'erro', 'diagnostico'],
    isPreset: true,
    template: `Estou investigando um bug em {{stack=Angular / TypeScript|Backend / API|SQL / Banco de Dados|Infra / Build}}.

- O que deveria acontecer: {{esperado}}
- O que está acontecendo / erro: {{erro}}

Não chute uma única solução às cegas. Me entregue:
1. As **3 causas raiz mais prováveis** (da mais provável para a menos provável).
2. Um comando ou log rápido para confirmar qual delas é a culpada.
3. A correção mínima e segura para cada cenário.`,
  },
  {
    id: 'preset-arquitetura',
    title: 'Arquitetura & Trade-offs',
    summary: 'Compara abordagens técnicas com prós, contras, complexidade e recomendação direta.',
    category: 'dev',
    color: 'violet',
    tags: ['arquitetura', 'decisao', 'tradeoffs'],
    isPreset: true,
    template: `Preciso tomar uma decisão técnica sobre: {{problema}}.

Contexto:
- Escala / tipo de projeto: {{escala=Projeto pessoal / MVP|Sistema em produção médio|Alta escala}}
- Restrições: {{restricoes=Simplicidade e baixo custo}}

Compare 2 a 3 abordagens viáveis em uma tabela (Prós, Contras, Complexidade, Quando escolher) e feche com **1 recomendação clara** explicando o motivo.`,
  },
  {
    id: 'preset-corrigir-texto',
    title: 'Corrigir & Melhorar Texto',
    summary: 'Corrige erros de português, pontuação e formatação de qualquer texto escrito correndo.',
    category: 'produtividade',
    color: 'cyan',
    tags: ['texto', 'correcao', 'portugues', 'formatacao'],
    isPreset: true,
    template: `Revise e melhore o texto abaixo sem mudar a minha ideia original.

Configuração:
- Nível de ajuste: {{nivel_ajuste=Apenas corrigir erros e pontuação|Melhorar clareza mantendo meu estilo|Reescrever deixando bem fluido e profissional}}
- Tom: {{tom=Natural / igual ao original|Profissional|Direto ao ponto|Amigável}}

Entregue:
1. O **texto corrigido e bem formatado**, pronto para copiar e usar.
2. Uma lista bem curta (máximo 3 pontos) só se houver alguma mudança importante de sentido ou clareza.

Texto original:
{{texto}}`,
  },
  {
    id: 'preset-organizar-texto',
    title: 'Organizar Texto Bagunçado',
    summary: 'Transforma anotações soltas, rascunhos ou transcrições de áudio em algo limpo e estruturado.',
    category: 'produtividade',
    color: 'amber',
    tags: ['texto', 'organizar', 'notas', 'estruturar'],
    isPreset: true,
    template: `Pegue o texto bagunçado / anotações soltas abaixo e organize de forma clara, lógica e fácil de ler.

- Formato desejado: {{formato=Tópicos com subtítulos|Texto corrido bem estruturado|Checklist acionável|Tabela resumo}}
- Público / uso: {{uso=Uso pessoal / referência rápida|Enviar para equipe ou cliente|Documentação}}

Remova repetições, corrija erros e destaque o que for mais importante sem inventar informações que não estão no texto.

Texto / anotações:
{{texto}}`,
  },
  {
    id: 'preset-resumir-texto',
    title: 'Resumir Texto Longo (TL;DR)',
    summary: 'Condensa artigos, documentos ou conversas longas nos pontos que realmente importam.',
    category: 'produtividade',
    color: 'emerald',
    tags: ['resumo', 'tldr', 'leitura', 'texto'],
    isPreset: true,
    template: `Faça um resumo claro e fiel do texto abaixo.

- Tamanho: {{tamanho=Ultra curto (3 linhas)|Médio (5 a 7 bullets)|Detalhado por seções}}
- Priorizar: {{foco=Ideias principais|Decisões, prazos e pendências|Dados e números importantes}}

Use linguagem simples e direta, sem enrolação.

Texto:
{{texto}}`,
  },
  {
    id: 'preset-traduzir-texto',
    title: 'Traduzir com Naturalidade',
    summary: 'Traduz textos preservando contexto, naturalidade e termos técnicos sem soar literal.',
    category: 'produtividade',
    color: 'violet',
    tags: ['traducao', 'ingles', 'texto', 'idiomas'],
    isPreset: true,
    template: `Traduza o texto abaixo para {{idioma=Inglês|Português (BR)|Espanhol}} de forma natural, como um nativo escreveria.

- Estilo: {{estilo=Natural e fluente|Profissional / corporativo|Técnico (TI / Dev)}}

Regras:
- Evite traduções literais ou robóticas.
- Mantenha a formatação original e preserve termos técnicos quando forem padrão na área.
- Entregue apenas o texto traduzido pronto para usar.

Texto:
{{texto}}`,
  },
  {
    id: 'preset-plano-acao',
    title: 'Resumo + Plano de Ação',
    summary: 'Transforma textos longos, notas ou ideias soltas em decisões claras e próximos passos.',
    category: 'produtividade',
    color: 'amber',
    tags: ['resumo', 'tarefas', 'clareza'],
    isPreset: true,
    template: `Organize o conteúdo abaixo em um resumo executivo e um plano de ação objetivo.

Objetivo final: {{objetivo=Executar ainda hoje|Planejar a semana|Apresentar para outra pessoa}}

Entregue em:
1. **Resumo em 3 bullets** (o que realmente importa).
2. **Checklist de próximos passos** em ordem de prioridade (do mais rápido/impactante ao mais longo).
3. **Pontos em aberto / riscos** que preciso decidir.

Conteúdo:
{{conteudo}}`,
  },
  {
    id: 'preset-reescrita',
    title: 'Reescrita & Mensagem Profissional',
    summary: 'Melhora clareza, tom e objetividade de e-mails, mensagens de WhatsApp ou Slack.',
    category: 'produtividade',
    color: 'emerald',
    tags: ['texto', 'email', 'comunicacao'],
    isPreset: true,
    template: `Reescreva a mensagem abaixo mantendo a minha intenção, mas deixando mais clara e natural.

- Tom desejado: {{tom=Direto e educado|Profissional / formal|Leve e amigável|Firme e assertivo}}
- Canal: {{canal=WhatsApp / Slack|E-mail|LinkedIn}}

Me dê **2 versões** (uma curta e outra um pouco mais completa) prontas para enviar.

Rascunho:
{{rascunho}}`,
  },
  {
    id: 'preset-suporte-triagem',
    title: 'Triagem & Resposta de Chamado',
    summary: 'Analisa o relato do cliente, classifica prioridade, gera checklist interno e rascunha a resposta.',
    category: 'suporte',
    color: 'cyan',
    tags: ['suporte', 'triagem', 'ticket', 'cliente'],
    isPreset: true,
    template: `Atue como especialista de suporte técnico sênior em {{sistema=Sistema web|App mobile|API / Integração}}.

Analise o relato do cliente abaixo e me entregue:
1. **Triagem rápida**: tipo (Bug / Dúvida / Melhoria / Acesso), severidade sugerida e possíveis causas técnicas.
2. **Checklist de verificação** (2 a 4 passos objetivos para eu investigar agora).
3. **Resposta pronta para o cliente** para enviar via {{canal=WhatsApp / Chat|E-mail|Ticket / Chamado}} em **2 versões** (uma curta e direta, outra mais detalhada), com tom humano, educado e sem cara de robô.

Relato do cliente:
{{relato}}`,
  },
  {
    id: 'preset-suporte-desescalar',
    title: 'Desescalar Cliente Urgente / Irritado',
    summary: 'Gera uma resposta empática, calma e firme para acalmar o cliente e focar na solução.',
    category: 'suporte',
    color: 'rose',
    tags: ['suporte', 'urgencia', 'empatia', 'cliente'],
    isPreset: true,
    template: `Atue como líder de suporte técnico experiente em atendimento humano e resolução de crises.

Preciso responder um cliente que está frustrado ou cobrando urgência.
- Canal de envio: {{canal=WhatsApp / Chat|E-mail|Ticket / Chamado}}
- Status real do nosso lado: {{status_real=Estamos investigando agora e retorno em breve|Correção já em andamento|Problema identificado e em validação}}
- Próximo retorno / prazo: {{proximo_passo=Retorno com atualização em até 30 minutos|Atualizo ainda hoje}}

Regras da resposta:
- Valide a frustração do cliente sem ser defensivo e sem inventar desculpas técnicas.
- Evite frases robóticas ("lamentamos o transtorno", "sua solicitação é muito importante").
- Deixe claro o que já está sendo feito e quando ele terá o próximo retorno.
- Entregue **2 versões**: curta (rápida) e completa.

Mensagem do cliente:
{{mensagem_cliente}}`,
  },
  {
    id: 'preset-suporte-traduzir',
    title: 'Traduzir Técnico → Cliente',
    summary: 'Transforma uma explicação técnica de bug ou manutenção em linguagem clara e tranquila.',
    category: 'suporte',
    color: 'emerald',
    tags: ['suporte', 'comunicacao', 'bug', 'cliente'],
    isPreset: true,
    template: `Reescreva a explicação técnica abaixo para um cliente não técnico, mantendo transparência e passando segurança.

- Canal: {{canal=WhatsApp / Chat|E-mail|Ticket / Chamado}}
- Impacto / situação: {{impacto=Resolvido sem perda de dados|Instabilidade temporária já normalizada|Ajuste preventivo em andamento}}

Regras:
- Zero jargão técnico (sem falar de stack trace, endpoint, deploy, cache, etc., a menos que ajude o cliente).
- Foque em: o que aconteceu de forma simples, o que foi feito para corrigir e o que muda para ele agora.
- Entregue **2 versões** (curta e completa), naturais e prontas para enviar.

Explicação técnica:
{{explicacao_tecnica}}`,
  },
  {
    id: 'preset-suporte-evidencias',
    title: 'Pedir Evidências de Bug',
    summary: 'Solicita prints, passos ou dados do usuário de forma leve, sem parecer burocrático.',
    category: 'suporte',
    color: 'amber',
    tags: ['suporte', 'bug', 'evidencias', 'cliente'],
    isPreset: true,
    template: `Escreva uma mensagem educada, leve e objetiva para pedir mais detalhes ao cliente e conseguir reproduzir um problema.

- Canal: {{canal=WhatsApp / Chat|E-mail|Ticket / Chamado}}
- Problema relatado: {{problema_relatado}}
- O que preciso que o cliente envie: {{o_que_falta=Print da tela + passo a passo|Usuário/e-mail afetado + horário aproximado|Vídeo curto ou link da tela com erro}}

Regras:
- Explique em 1 frase que esses dados ajudam a resolver mais rápido.
- Peça em formato super fácil de responder (sem interrogatório burocrático).
- Entregue **2 versões**: curta (WhatsApp) e completa (E-mail/Ticket).`,
  },
  {
    id: 'preset-suporte-escopo',
    title: 'Alinhar Prazo ou Fora de Escopo',
    summary: 'Ajuda a negociar prazo, explicar atraso ou dizer "não" para pedidos fora de escopo com elegância.',
    category: 'suporte',
    color: 'violet',
    tags: ['suporte', 'prazo', 'escopo', 'negociacao'],
    isPreset: true,
    template: `Escreva uma resposta clara, respeitosa e firme para alinhar expectativa com um cliente.

- Canal: {{canal=WhatsApp / Chat|E-mail|Ticket / Chamado}}
- Motivo principal: {{motivo=Pedido fora do escopo atual|Precisa de mais prazo para entregar com segurança|Dependência externa / terceiros}}
- Alternativa ou proposta: {{alternativa=Entregar uma solução paliativa agora e a definitiva depois|Agendar para a próxima janela/sprint|Enviar estimativa de prazo e custo}}

Regras:
- Seja transparente sem soar ríspido nem prometer o que não dá para cumprir.
- Feche com uma pergunta simples de confirmação do próximo passo.
- Entregue **2 versões** (curta e completa), prontas para enviar.

Pedido / contexto do cliente:
{{pedido_cliente}}`,
  },
  {
    id: 'preset-suporte-fechamento',
    title: 'Fechamento & Validação de Chamado',
    summary: 'Comunica a solução aplicada de forma simples e pede confirmação para encerrar o atendimento.',
    category: 'suporte',
    color: 'emerald',
    tags: ['suporte', 'fechamento', 'resolvido', 'cliente'],
    isPreset: true,
    template: `Escreva uma mensagem cordial e objetiva informando ao cliente que o chamado foi resolvido.

- Canal: {{canal=WhatsApp / Chat|E-mail|Ticket / Chamado}}
- Ação necessária do cliente: {{acao_cliente=Apenas testar novamente|Atualizar a página (Ctrl+F5) ou entrar novamente|Nenhuma ação necessária}}

Regras:
- Resuma em linguagem simples o que foi corrigido/ajustado.
- Convide o cliente a testar e confirmar se está tudo certo para encerrarmos o chamado.
- Entregue **2 versões** (curta e completa), naturais e sem cara de resposta automática.

Solução aplicada:
{{solucao_aplicada}}`,
  },
  {
    id: 'preset-dj-set',
    title: 'Curadoria de Set & Transições',
    summary: 'Ajuda a estruturar a jornada de energia, BPM e clima de um set de DJ.',
    category: 'musica',
    color: 'rose',
    tags: ['dj', 'set', 'curadoria', 'energia'],
    isPreset: true,
    template: `Atue como curador musical e DJ experiente. Me ajude a estruturar um set com as seguintes características:

- Estilo / gênero principal: {{estilo=House / Tech House|Melodic Techno|Afro House|Open Format}}
- Duração do set: {{duracao=1 hora|2 horas|3 horas}}
- Momento / pista: {{momento=Warm-up|Peak time|After / Sunset|Live / YouTube}}

Monte:
1. **Curva de energia e faixa de BPM** dividida em blocos de tempo.
2. **Dicas de virada de clima** entre os blocos (texturas, breaks, acapellas ou elementos percussivos).
3. **Referências de artistas/labels** que conversam bem com essa proposta.`,
  },
];
