import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AboutSectionComponent } from '../../components/about-section/about-section.component';
import { HeroCardComponent } from '../../components/hero-card/hero-card.component';
import { ProjectListComponent } from '../../components/project-list/project-list.component';
import { SoundLabComponent } from '../../components/sound-lab/sound-lab.component';
import { ToolsSectionComponent } from '../../components/tools-section/tools-section.component';

@Component({
  selector: 'app-home-page',
  imports: [
    AboutSectionComponent,
    HeroCardComponent,
    ProjectListComponent,
    SoundLabComponent,
    ToolsSectionComponent,
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent {}
