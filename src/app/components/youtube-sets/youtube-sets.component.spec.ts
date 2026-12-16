import { TestBed } from '@angular/core/testing';
import { YoutubeSetsComponent } from './youtube-sets.component';

describe('YoutubeSetsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YoutubeSetsComponent],
    }).compileComponents();
  });

  it('should render the Videos heading and YouTube channel link', () => {
    const fixture = TestBed.createComponent(YoutubeSetsComponent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.videos-header h3')?.textContent?.trim()).toBe('Vídeos');

    const channelLink = element.querySelector(
      '.videos-header a',
    ) as HTMLAnchorElement | null;
    expect(channelLink?.href).toBe('https://www.youtube.com/@egbhub');
    expect(channelLink?.target).toBe('_blank');
  });

  it('should render both YouTube video set cards with external links', () => {
    const fixture = TestBed.createComponent(YoutubeSetsComponent);
    fixture.detectChanges();

    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('a.set'),
    ) as HTMLAnchorElement[];

    expect(links.length).toBe(2);
    expect(links[0].href).toBe('https://www.youtube.com/watch?v=YmbLRSN0kNs');
    expect(links[1].href).toBe('https://www.youtube.com/watch?v=13XzM0Aps1g');
    expect(links.every((link) => link.target === '_blank')).toBe(true);
    expect(links.every((link) => link.rel === 'noopener noreferrer')).toBe(true);
  });
});
