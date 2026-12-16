# Bruno Monteiro — DJ & Desenvolvedor

Portfólio pessoal e suíte de ferramentas práticas do dia a dia em **Angular 22**, com processamento **100% local no navegador**, tema **Claro / Escuro** (com assets dedicados para cada tema) e carregamento sob demanda (*lazy-loading*).

🔗 **Site no ar:** [djbrunomonteiro.com.br](https://djbrunomonteiro.com.br)

---

## Prévia

### Página Inicial
![Home — Portfólio Bruno Monteiro](docs/screenshots/home.jpg)

### Hub de Ferramentas
![Ferramentas úteis — Portfólio Bruno Monteiro](docs/screenshots/ferramentas.png)

---

## Destaques do Portfólio

- **DJ & Música**: **Sound Lab** interativo (Web Audio API com 4 loops em MP3 otimizados, medidor de frequência em tempo real, volume e modo aleatório), player do **SoundCloud** e galeria de **Vídeos / Sets** no YouTube.
- **Dev & Projetos**: vitrine de projetos fullstack e apps desenvolvidos.
- **Tema Claro & Escuro**: alternância persistida em `localStorage`, respeito à preferência inicial do sistema e imagens/fotos dedicadas para cada tema.
- **Modal de Contato**: acesso rápido ao e-mail com cópia em 1 clique e atalho `mailto:`.

---

## Ferramentas Úteis (`/ferramentas`)

Todas as ferramentas rodam **100% client-side** — nenhum arquivo é enviado para servidores externos.

| Ferramenta | Rota | Principais recursos |
| --- | --- | --- |
| **Estúdio de PDF** | `/ferramentas/pdf` | Imagens → PDF, PDF → PNG/JPEG/WebP (com `.zip`), juntar PDFs, dividir/rotacionar páginas e extrair texto |
| **Estúdio de Imagens** | `/ferramentas/imagens` | Corte visual interativo (`Livre`, `1:1`, `16:9`, `4:5`, `9:16`, `4:3`), girar/espelhar, redimensionar e comprimir/converter em lote (`WebP`, `JPEG`, `PNG`) |
| **Conversor de Áudio** | `/ferramentas/audio` | Conversão em lote para **MP3** (`128–320 kbps`) ou **WAV** (`16/24-bit`), sample rate, mono/estéreo, normalização de pico e download em `.zip` |
| **Datas em Planilhas → ISO** | `/ferramentas/planilhas-iso` | Upload (`.xlsx`, `.xls`, `.csv`, `.tsv`) ou colar direto do Excel, detecção automática de colunas, suporte a datas BR/US/texto/serial Excel e exportação em `.xlsx`, `.csv` ou TSV |
| **Stickers de Prompts** | `/ferramentas/stickers-prompts` | Mural de prompts reutilizáveis com variáveis inteligentes (`{{campo}}`, `{{opção=A\|B\|C}}`), presets curados (Estudos, Dev, Suporte & Clientes, Produtividade, Música/DJ), categorias dinâmicas, favoritos, preview ao vivo e atalhos para ChatGPT, Claude e Gemini |
| **Acervo de Conhecimento** | `/ferramentas/acervo` | Agregador de acervos gratuitos de livros, e-books e cursos (InfoLivros, Sebrae, Banco Central, CVM, ENAP, UFF, BibliotecaDev, Kultivi, MEC, USP, British Council e mais) com busca, filtros, favoritos e backup JSON |

---

## Stack & Tecnologias

- **Angular 22** (Standalone Components, Signals, `OnPush`, rotas *lazy-loaded*)
- **TypeScript** & **SCSS** com tokens semânticos de tema (`:root` / `[data-theme='light']`)
- **Vitest** (`@angular/build:unit-test`) para testes unitários e de componentes
- **Bibliotecas client-side (carregadas sob demanda)**: `pdf-lib`, `pdfjs-dist`, `xlsx`, `@breezystack/lamejs`, `jszip`

---

## Como rodar localmente

```bash
npm install
npm start
```

Acesse `http://localhost:4200/` no navegador.

## Testes e Build

```bash
npm test -- --watch=false
npm run build
```

## Deploy (SSH + rsync)

O script [scripts/deploy.sh](scripts/deploy.sh) gera o build de produção e sincroniza `dist/site-pessoal/browser/` para a VPS (`minhavps2`), preservando `favicon.ico`, `app-ads.txt`, `.htaccess` e `.well-known/`:

```bash
# Simular antes de publicar
npm run deploy:dry

# Publicar em produção
npm run deploy
```

## Estrutura do Projeto

- `src/app/components/`: cabeçalho, hero, Sound Lab, SoundCloud, vídeos, projetos, sobre, modal de contato e rodapé.
- `src/app/pages/`: páginas `Home` e hub `Ferramentas`.
- `src/app/tools/`: motores, testes e páginas lazy-loaded das 6 ferramentas.
- `src/app/services/`: `ThemeService` e `ContactModalService`.
- `public/assets/`: imagens (dark e light), fontes e loops de áudio.
- `scripts/`: automação de deploy via SSH/rsync.
- `docs/`: screenshots do README e referência histórica do site estático original.
