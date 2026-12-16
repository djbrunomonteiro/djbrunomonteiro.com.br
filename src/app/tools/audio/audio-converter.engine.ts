import { stripExtension } from '../shared/download.util';

export type AudioOutputFormat = 'mp3' | 'wav';
export type Mp3Bitrate = 128 | 192 | 256 | 320;
export type WavBitDepth = 16 | 24;
export type SampleRateOption = 'original' | 44100 | 48000;
export type ChannelOption = 'original' | 1 | 2;

export interface AudioConvertOptions {
  readonly format: AudioOutputFormat;
  readonly mp3Bitrate: Mp3Bitrate;
  readonly wavBitDepth: WavBitDepth;
  readonly sampleRate: SampleRateOption;
  readonly channels: ChannelOption;
  readonly normalizePeak: boolean;
}

export interface ConvertedAudioResult {
  readonly blob: Blob;
  readonly filename: string;
  readonly duration: number;
  readonly sampleRate: number;
  readonly channels: number;
  readonly originalSize: number;
  readonly outputSize: number;
}

export function floatTo16BitPcm(samples: Float32Array): Int16Array {
  const output = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    output[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }
  return output;
}

export function normalizeChannelData(
  channels: readonly Float32Array[],
  targetPeak = 0.944, // ~ -0.5 dB
): Float32Array[] {
  let maxAbs = 0;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) {
      const abs = Math.abs(ch[i]);
      if (abs > maxAbs) maxAbs = abs;
    }
  }

  if (maxAbs < 1e-6) {
    return channels.map((ch) => new Float32Array(ch));
  }

  const gain = targetPeak / maxAbs;
  return channels.map((ch) => {
    const out = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i++) {
      out[i] = Math.max(-1, Math.min(1, ch[i] * gain));
    }
    return out;
  });
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

export function encodeWavBytes(
  channels: readonly Float32Array[],
  sampleRate: number,
  bitDepth: WavBitDepth,
): Uint8Array {
  const numChannels = channels.length;
  const numFrames = channels[0]?.length ?? 0;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  if (bitDepth === 16) {
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        const int16 = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
        view.setInt16(offset, int16, true);
        offset += 2;
      }
    }
  } else {
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        const int24 = s < 0 ? Math.round(s * 0x800000) : Math.round(s * 0x7fffff);
        view.setUint8(offset, int24 & 0xff);
        view.setUint8(offset + 1, (int24 >> 8) & 0xff);
        view.setUint8(offset + 2, (int24 >> 16) & 0xff);
        offset += 3;
      }
    }
  }

  return new Uint8Array(buffer);
}

export async function encodeMp3Blob(
  channels: readonly Float32Array[],
  sampleRate: number,
  bitrateKbps: Mp3Bitrate,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const numChannels = Math.min(2, Math.max(1, channels.length));
  const encoder = new Mp3Encoder(numChannels, sampleRate, bitrateKbps);

  const left = floatTo16BitPcm(channels[0]);
  const right = numChannels === 2 ? floatTo16BitPcm(channels[1]) : undefined;
  const blockSize = 1152;
  const mp3Parts: BlobPart[] = [];
  let chunksSinceYield = 0;

  for (let i = 0; i < left.length; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const rightChunk = right ? right.subarray(i, i + blockSize) : undefined;
    const encoded = encoder.encodeBuffer(leftChunk, rightChunk);
    if (encoded.length > 0) {
      mp3Parts.push(new Uint8Array(encoded));
    }

    chunksSinceYield++;
    if (chunksSinceYield >= 220) {
      chunksSinceYield = 0;
      onProgress?.(Math.min(98, Math.round((i / left.length) * 100)));
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    mp3Parts.push(new Uint8Array(flushed));
  }
  onProgress?.(100);

  return new Blob(mp3Parts, { type: 'audio/mpeg' });
}

async function resampleBuffer(
  source: AudioBuffer,
  targetSampleRate: number,
  targetChannels: number,
): Promise<AudioBuffer> {
  if (source.sampleRate === targetSampleRate && source.numberOfChannels === targetChannels) {
    return source;
  }

  const length = Math.max(1, Math.ceil(source.duration * targetSampleRate));
  const offline = new OfflineAudioContext(targetChannels, length, targetSampleRate);
  const srcNode = offline.createBufferSource();
  srcNode.buffer = source;
  srcNode.connect(offline.destination);
  srcNode.start(0);
  return offline.startRendering();
}

export async function convertAudioFile(
  file: File,
  options: AudioConvertOptions,
  onProgress?: (pct: number) => void,
): Promise<ConvertedAudioResult> {
  onProgress?.(5);
  const arrayBuffer = await file.arrayBuffer();
  const audioCtx = new AudioContext();

  let decoded: AudioBuffer;
  try {
    decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
  } catch {
    await audioCtx.close();
    throw new Error(
      `Não foi possível decodificar "${file.name}". Verifique se o formato é suportado pelo navegador.`,
    );
  } finally {
    if (audioCtx.state !== 'closed') {
      await audioCtx.close();
    }
  }

  onProgress?.(20);
  const targetSampleRate =
    options.sampleRate === 'original' ? decoded.sampleRate : options.sampleRate;
  const targetChannels =
    options.channels === 'original'
      ? Math.min(2, decoded.numberOfChannels)
      : options.channels;

  const processed = await resampleBuffer(decoded, targetSampleRate, targetChannels);
  onProgress?.(35);

  const rawChannels: Float32Array[] = [];
  for (let c = 0; c < processed.numberOfChannels; c++) {
    rawChannels.push(processed.getChannelData(c));
  }

  const finalChannels = options.normalizePeak
    ? normalizeChannelData(rawChannels)
    : rawChannels;

  let blob: Blob;
  let ext: string;

  if (options.format === 'wav') {
    const wavBytes = encodeWavBytes(finalChannels, processed.sampleRate, options.wavBitDepth);
    blob = new Blob([new Uint8Array(wavBytes)], { type: 'audio/wav' });
    ext = 'wav';
    onProgress?.(100);
  } else {
    blob = await encodeMp3Blob(finalChannels, processed.sampleRate, options.mp3Bitrate, (p) =>
      onProgress?.(35 + Math.round(p * 0.65)),
    );
    ext = 'mp3';
  }

  return {
    blob,
    filename: `${stripExtension(file.name)}.${ext}`,
    duration: processed.duration,
    sampleRate: processed.sampleRate,
    channels: processed.numberOfChannels,
    originalSize: file.size,
    outputSize: blob.size,
  };
}
