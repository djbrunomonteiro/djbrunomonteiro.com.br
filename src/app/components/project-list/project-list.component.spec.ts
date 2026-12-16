import { TestBed } from '@angular/core/testing';
import { ProjectListComponent } from './project-list.component';

describe('ProjectListComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectListComponent],
    }).compileComponents();
  });

  it('should render all 7 real projects with external links and thumbnails', () => {
    const fixture = TestBed.createComponent(ProjectListComponent);
    fixture.detectChanges();

    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('a.project'),
    ) as HTMLAnchorElement[];

    expect(links.length).toBe(7);
    expect(links.map((a) => a.href)).toEqual([
      'https://egbhub.com.br/',
      'https://play.google.com/store/apps/details?id=br.com.deupeixe.app',
      'https://deupeixe.com.br/',
      'https://deuagro.com.br/',
      'https://deufruto.com.br/',
      'https://revistabilingue.com.br/',
      'https://kathedral.com.br/',
    ]);

    const images = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('a.project img'),
    ) as HTMLImageElement[];
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      '/assets/egbhub.webp',
      '/assets/deupeixe-app.webp',
      '/assets/deupeixe.webp',
      '/assets/deuagro.webp',
      '/assets/deufruto.webp',
      '/assets/revista-bilingue.webp',
      '/assets/kathedral.webp',
    ]);
  });
});
