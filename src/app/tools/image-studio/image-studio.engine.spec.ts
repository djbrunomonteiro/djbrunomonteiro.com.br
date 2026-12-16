import { describe, expect, it } from 'vitest';
import {
  clampCropRect,
  computeCenteredCrop,
  computeSavingsPercent,
  computeTargetDimensions,
  formatToExtension,
} from './image-studio.engine';

describe('image-studio.engine', () => {
  it('computes centered crop rects for aspect presets', () => {
    // 2000x1000 image cropped to 1:1 -> centered 0.5 width x 1 height
    const square = computeCenteredCrop(2000, 1000, '1:1');
    expect(square.width).toBeCloseTo(0.5, 4);
    expect(square.height).toBeCloseTo(1, 4);
    expect(square.x).toBeCloseTo(0.25, 4);
    expect(square.y).toBeCloseTo(0, 4);

    // Free preset returns full image
    expect(computeCenteredCrop(1200, 800, 'free')).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
  });

  it('clamps crop rectangles within 0..1 bounds', () => {
    const clamped = clampCropRect({ x: -0.2, y: 0.9, width: 0.5, height: 0.5 });
    expect(clamped.x).toBe(0);
    expect(clamped.y).toBeCloseTo(0.5, 4);
    expect(clamped.width).toBe(0.5);
    expect(clamped.height).toBe(0.5);
  });

  it('computes resized dimensions preserving aspect ratio without upscaling', () => {
    expect(computeTargetDimensions(2000, 1000, 1000)).toEqual({ width: 1000, height: 500 });
    expect(computeTargetDimensions(800, 600, 1200)).toEqual({ width: 800, height: 600 });
  });

  it('computes savings percentage and file extensions', () => {
    expect(computeSavingsPercent(1000, 400)).toBe(60);
    expect(computeSavingsPercent(1000, 1200)).toBe(-20);
    expect(formatToExtension('image/webp')).toBe('webp');
    expect(formatToExtension('image/jpeg')).toBe('jpg');
    expect(formatToExtension('image/png')).toBe('png');
  });
});
