import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToolsSectionComponent } from '../../components/tools-section/tools-section.component';

@Component({
  selector: 'app-tools-page',
  imports: [RouterLink, ToolsSectionComponent],
  templateUrl: './tools-page.component.html',
  styleUrl: './tools-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolsPageComponent {}
