import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TOOLS_REGISTRY } from '../../tools.registry';

@Component({
  selector: 'app-tool-shell',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './tool-shell.component.html',
  styleUrl: './tool-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolShellComponent {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly fullWidth = input<boolean>(false);

  readonly tools = TOOLS_REGISTRY;
}
