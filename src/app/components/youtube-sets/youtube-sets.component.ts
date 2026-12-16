import { ChangeDetectionStrategy, Component } from '@angular/core';

export interface YoutubeSet {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly cover: string;
}

@Component({
  selector: 'app-youtube-sets',
  templateUrl: './youtube-sets.component.html',
  styleUrl: './youtube-sets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YoutubeSetsComponent {
  readonly channelUrl = 'https://www.youtube.com/@egbhub';

  readonly sets: readonly YoutubeSet[] = [
    {
      id: 'YmbLRSN0kNs',
      title: 'Gospel Remix – Set House Trance',
      url: 'https://www.youtube.com/watch?v=YmbLRSN0kNs',
      cover: '/assets/set-1.webp',
    },
    {
      id: '13XzM0Aps1g',
      title: 'Eletrônica 2020 – Live Set',
      url: 'https://www.youtube.com/watch?v=13XzM0Aps1g',
      cover: '/assets/set-2.webp',
    },
  ];
}
