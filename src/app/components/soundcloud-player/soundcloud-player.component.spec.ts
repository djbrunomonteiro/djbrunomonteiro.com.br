import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { SoundcloudPlayerComponent } from './soundcloud-player.component';

describe('SoundcloudPlayerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SoundcloudPlayerComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    }).compileComponents();
  });

  it('should build the expected SoundCloud embed URL', () => {
    const fixture = TestBed.createComponent(SoundcloudPlayerComponent);
    const url = fixture.componentInstance.embedUrlString();

    expect(url).toContain('https://w.soundcloud.com/player/?');
    expect(url).toContain('url=https%3A%2F%2Fapi.soundcloud.com%2Fusers%2F2968286');
    expect(url).toContain('color=%2300c7f4');
    expect(url).toContain('hide_related=true');
    expect(url).toContain('show_comments=false');
    expect(url).toContain('show_teaser=false');
  });

  it('should render placeholder with fallback link and load iframe when deferred block completes', async () => {
    const fixture = TestBed.createComponent(SoundcloudPlayerComponent);
    fixture.detectChanges();

    const deferBlocks = await fixture.getDeferBlocks();
    expect(deferBlocks.length).toBe(1);

    await deferBlocks[0].render(DeferBlockState.Placeholder);
    const placeholderLink = fixture.nativeElement.querySelector(
      '.player-placeholder a',
    ) as HTMLAnchorElement | null;
    expect(placeholderLink?.href).toContain('https://soundcloud.com/djbrunomonteiro');

    await deferBlocks[0].render(DeferBlockState.Complete);
    const iframe = fixture.nativeElement.querySelector('iframe') as HTMLIFrameElement | null;
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('loading')).toBe('lazy');
    expect(iframe?.src).toContain('w.soundcloud.com/player/');
  });
});
