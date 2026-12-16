import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ContactModalService } from '../../services/contact-modal.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHeaderComponent {
  protected readonly themeService = inject(ThemeService);
  private readonly contactModal = inject(ContactModalService);

  toggleTheme(): void {
    this.themeService.toggle();
  }

  openContact(): void {
    this.contactModal.open();
  }
}
