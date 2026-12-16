import { describe, expect, it } from 'vitest';
import {
  encodeWavBytes,
  floatTo16BitPcm,
  normalizeChannelData,
} from './audio-converter.engine';

describe('audio-converter.engine', () => {
  it('encodes valid 16-bit and 24-bit WAV headers and sizes', () => {
    const left = new Float32Array([0, 0.5, -0.5, 1]);
    const right = new Float32Array([0, -0.5, 0.5, -1]);

    const wav16 = encodeWavBytes([left, right], 44100, 16);
    expect(wav16.length).toBe(44 + 4 * 2 * 2);
    expect(String.fromCharCode(...wav16.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav16.slice(8, 12))).toBe('WAVE');

    const wav24 = encodeWavBytes([left, right], 48000, 24);
    expect(wav24.length).toBe(44 + 4 * 2 * 3);
  });

  it('normalizes peak amplitude to targetPeak and keeps silence unchanged', () => {
    const quiet = [new Float32Array([0, 0.25, -0.5, 0.1])];
    const normalized = normalizeChannelData(quiet, 0.95);
    expect(Math.abs(normalized[0][2])).toBeCloseTo(0.95, 4);

    const silent = [new Float32Array([0, 0, 0])];
    expect(Array.from(normalizeChannelData(silent)[0])).toEqual([0, 0, 0]);
  });

  it('clamps float samples when converting to 16-bit PCM', () => {
    const pcm = floatTo16BitPcm(new Float32Array([-1.5, 0, 1.5]));
    expect(pcm[0]).toBe(-32768);
    expect(pcm[1]).toBe(0);
    expect(pcm[2]).toBe(32767);
  });
});
