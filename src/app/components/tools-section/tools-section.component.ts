import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  TOOL_CATEGORIES,
  TOOLS_REGISTRY,
  ToolCategory,
  ToolDefinition,
} from '../../tools/tools.registry';

@Component({
  selector: 'app-tools-section',
  imports: [RouterLink],
  templateUrl: './tools-section.component.html',
  styleUrl: './tools-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolsSectionComponent {
  readonly standalonePage = input<boolean>(false);
  readonly category = signal<ToolCategory>('all');
  readonly tools: readonly ToolDefinition[] = TOOLS_REGISTRY;
  readonly filters = TOOL_CATEGORIES;

  readonly visibleTools = computed(() =>
    this.category() === 'all'
      ? this.tools
      : this.tools.filter((tool) => tool.category === this.category()),
  );

  setCategory(category: ToolCategory): void {
    this.category.set(category);
  }
}
