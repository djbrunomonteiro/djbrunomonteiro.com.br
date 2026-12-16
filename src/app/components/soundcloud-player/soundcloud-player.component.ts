import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-soundcloud-player',
  templateUrl: './soundcloud-player.component.html',
  styleUrl: './soundcloud-player.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoundcloudPlayerComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly userId = input<string>('2968286');
  readonly accentColor = input<string>('#00c7f4');
  readonly height = input<number>(300);
  readonly profileUrl = input<string>('https://soundcloud.com/djbrunomonteiro');

  readonly embedUrlString = computed(() => {
    const params = new URLSearchParams({
      url: `https://api.soundcloud.com/users/${this.userId()}`,
      color: this.accentColor(),
      auto_play: 'false',
      hide_related: 'true',
      show_comments: 'false',
      show_user: 'true',
      show_reposts: 'false',
      show_teaser: 'false',
    });

    return `https://w.soundcloud.com/player/?${params.toString()}`;
  });

  readonly embedUrl = computed<SafeResourceUrl>(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.embedUrlString()),
  );
}
