import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';

export interface YoutubeSet {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly cover: string;
  readonly lightCover: string;
}

@Component({
  selector: 'app-youtube-sets',
  templateUrl: './youtube-sets.component.html',
  styleUrl: './youtube-sets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YoutubeSetsComponent {
  protected readonly themeService = inject(ThemeService);

  readonly channelUrl = 'https://www.youtube.com/@egbhub';

  readonly sets: readonly YoutubeSet[] = [
    {
      id: 'YmbLRSN0kNs',
      title: 'Gospel Remix – Set House Trance',
      url: 'https://www.youtube.com/watch?v=YmbLRSN0kNs',
      cover: '/assets/set-1.webp',
      lightCover: '/assets/set-1-light.webp',
    },
    {
      id: '13XzM0Aps1g',
      title: 'Eletrônica 2020 – Live Set',
      url: 'https://www.youtube.com/watch?v=13XzM0Aps1g',
      cover: '/assets/set-2.webp',
      lightCover: '/assets/set-2-light.webp',
    },
  ];

  backgroundFor(video: YoutubeSet): string {
    if (this.themeService.isLight()) {
      return `linear-gradient(0deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.35) 55%, transparent 100%), url(${video.lightCover})`;
    }
    return `linear-gradient(0deg, #02050bec, transparent 78%), url(${video.cover})`;
  }
}
