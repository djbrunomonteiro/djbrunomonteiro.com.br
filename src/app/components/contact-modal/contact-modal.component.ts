import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ContactModalService } from '../../services/contact-modal.service';

@Component({
  selector: 'app-contact-modal',
  templateUrl: './contact-modal.component.html',
  styleUrl: './contact-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class ContactModalComponent {
  protected readonly modal = inject(ContactModalService);

  readonly email = 'brunomonteiroestudio@gmail.com';
  readonly copied = signal(false);

  onEscape(): void {
    if (this.modal.isOpen()) {
      this.close();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  close(): void {
    this.copied.set(false);
    this.modal.close();
  }

  async copyEmail(): Promise<void> {
    await navigator.clipboard.writeText(this.email);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2500);
  }
}
