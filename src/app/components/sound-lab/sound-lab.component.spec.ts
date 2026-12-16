import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SoundLabComponent } from './sound-lab.component';

describe('SoundLabComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SoundLabComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    }).compileComponents();
  });

  it('should render the 4 base pads, volume slider and random button', () => {
    const fixture = TestBed.createComponent(SoundLabComponent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const padLabels = Array.from(element.querySelectorAll('.pad')).map((btn) =>
      btn.textContent?.trim(),
    );

    expect(padLabels).toEqual(['Base 1', 'Base 2', 'Base 3', 'Base 4']);
    expect(element.querySelector('.volume-value')?.textContent?.trim()).toBe('70%');
    expect(element.querySelector('.random')).toBeTruthy();

    const stopBtn = element.querySelector('.stop') as HTMLButtonElement | null;
    expect(stopBtn?.disabled).toBe(true);
  });

  it('should clamp and update volume percentage', () => {
    const fixture = TestBed.createComponent(SoundLabComponent);
    const component = fixture.componentInstance;

    component.setVolume(0.45);
    expect(component.volume()).toBe(0.45);
    expect(component.volumePercent()).toBe(45);

    component.setVolume(1.5);
    expect(component.volume()).toBe(1);

    component.setVolume(-0.2);
    expect(component.volume()).toBe(0);
  });

  it('should stop all and toggle a non-repeating random pad', () => {
    const fixture = TestBed.createComponent(SoundLabComponent);
    const component = fixture.componentInstance;

    const stopAllSpy = vi.spyOn(component, 'stopAll');
    const toggleSpy = vi.spyOn(component, 'toggle').mockResolvedValue();

    component.playRandom();
    expect(stopAllSpy).toHaveBeenCalledTimes(1);
    expect(toggleSpy).toHaveBeenCalledTimes(1);
    const firstPad = toggleSpy.mock.calls[0][0];

    component.playRandom();
    expect(toggleSpy).toHaveBeenCalledTimes(2);
    const secondPad = toggleSpy.mock.calls[1][0];

    expect(secondPad).not.toBe(firstPad);
  });
});
