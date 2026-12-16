import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Bruno Monteiro | DJ & Desenvolvedor',
    loadComponent: () =>
      import('./pages/home/home-page.component').then((m) => m.HomePageComponent),
  },
  {
    path: 'ferramentas',
    title: 'Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./pages/tools/tools-page.component').then((m) => m.ToolsPageComponent),
  },
  {
    path: 'ferramentas/pdf',
    title: 'Estúdio de PDF | Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./tools/pdf/pdf-studio-page.component').then((m) => m.PdfStudioPageComponent),
  },
  {
    path: 'ferramentas/imagens',
    title: 'Estúdio de Imagens | Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./tools/image-studio/image-studio-page.component').then(
        (m) => m.ImageStudioPageComponent,
      ),
  },
  {
    path: 'ferramentas/audio',
    title: 'Conversor de Áudio | Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./tools/audio/audio-converter-page.component').then(
        (m) => m.AudioConverterPageComponent,
      ),
  },
  {
    path: 'ferramentas/planilhas-iso',
    title: 'Datas em Planilhas → ISO | Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./tools/spreadsheet-iso/spreadsheet-iso-page.component').then(
        (m) => m.SpreadsheetIsoPageComponent,
      ),
  },
  {
    path: 'ferramentas/stickers-prompts',
    title: 'Stickers de Prompts | Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./tools/prompt-stickers/prompt-stickers-page.component').then(
        (m) => m.PromptStickersPageComponent,
      ),
  },
  {
    path: 'ferramentas/acervo',
    title: 'Acervo de Conhecimento | Ferramentas | Bruno Monteiro',
    loadComponent: () =>
      import('./tools/knowledge-hub/knowledge-hub-page.component').then(
        (m) => m.KnowledgeHubPageComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
