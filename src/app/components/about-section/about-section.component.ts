import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactModalService } from '../../services/contact-modal.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-about-section',
  templateUrl: './about-section.component.html',
  styleUrl: './about-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutSectionComponent {
  protected readonly themeService = inject(ThemeService);
  private readonly contactModal = inject(ContactModalService);

  openContact(): void {
    this.contactModal.open();
  }
}
