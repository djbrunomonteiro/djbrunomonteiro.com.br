import { ChangeDetectionStrategy, Component } from '@angular/core';

export interface Project {
  readonly name: string;
  readonly description: string;
  readonly image: string;
  readonly url: string;
}

@Component({
  selector: 'app-project-list',
  templateUrl: './project-list.component.html',
  styleUrl: './project-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectListComponent {
  readonly projects: readonly Project[] = [
    {
      name: 'EGB Hub',
      description:
        'Comunidade de música eletrônica cristã e gospel: remixes, previews, sets e fórum.',
      image: 'egbhub.webp',
      url: 'https://egbhub.com.br',
    },
    {
      name: 'DeuPeixe App',
      description:
        "App Android para criar peixes em caixas d'água e tanques: estoque, relatórios e fotos.",
      image: 'deupeixe-app.webp',
      url: 'https://play.google.com/store/apps/details?id=br.com.deupeixe.app',
    },
    {
      name: 'DeuPeixe',
      description: 'Portal de notícias, cotações e inteligência para o setor de piscicultura.',
      image: 'deupeixe.webp',
      url: 'https://deupeixe.com.br/',
    },
    {
      name: 'DeuAgro',
      description: 'Notícias, mercado e inovação para o agronegócio brasileiro.',
      image: 'deuagro.webp',
      url: 'https://deuagro.com.br/',
    },
    {
      name: 'DeuFruto',
      description: 'Informação especializada, técnicas e mercado da fruticultura.',
      image: 'deufruto.webp',
      url: 'https://deufruto.com.br/',
    },
    {
      name: 'reVISTA Bilíngue',
      description:
        'Revista multimídia bilíngue (Libras/Português) do IFSC sobre design, multimídia e acessibilidade.',
      image: 'revista-bilingue.webp',
      url: 'https://revistabilingue.com.br/',
    },
    {
      name: 'Kathedral',
      description:
        'Site institucional de inteligência contábil com foco em segurança e visão estratégica.',
      image: 'kathedral.webp',
      url: 'https://kathedral.com.br/',
    },
  ];
}
