import { stripExtension } from '../shared/download.util';

export type ImageOutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';
export type AspectPreset = 'free' | '1:1' | '16:9' | '4:5' | '9:16' | '4:3';

export interface CropRect {
  /** Normalized 0..1 coordinates relative to displayed (post-rotation) image */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ImageTransformOptions {
  readonly format: ImageOutputFormat;
  readonly quality: number; // 0.1 .. 1
  readonly maxWidth?: number;
  readonly rotation?: 0 | 90 | 180 | 270;
  readonly flipH?: boolean;
  readonly flipV?: boolean;
  readonly crop?: CropRect;
}

export interface ProcessedImageResult {
  readonly blob: Blob;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
  readonly originalSize: number;
  readonly outputSize: number;
  readonly savingsPercent: number;
}

export function formatToExtension(format: ImageOutputFormat): string {
  switch (format) {
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
  }
}

export function aspectRatioValue(preset: AspectPreset): number | null {
  switch (preset) {
    case '1:1':
      return 1;
    case '16:9':
      return 16 / 9;
    case '4:5':
      return 4 / 5;
    case '9:16':
      return 9 / 16;
    case '4:3':
      return 4 / 3;
    default:
      return null;
  }
}

/**
 * Computes a centered normalized CropRect (0..1) matching a target aspect ratio
 * on an image of dimensions (imgWidth x imgHeight).
 */
export function computeCenteredCrop(
  imgWidth: number,
  imgHeight: number,
  preset: AspectPreset,
): CropRect {
  const ratio = aspectRatioValue(preset);
  if (!ratio || imgWidth <= 0 || imgHeight <= 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }

  const imgRatio = imgWidth / imgHeight;
  let width = 1;
  let height = 1;

  if (imgRatio > ratio) {
    // Image is wider than target ratio -> constrain width
    width = ratio / imgRatio;
  } else {
    // Image is taller than target ratio -> constrain height
    height = imgRatio / ratio;
  }

  return {
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  };
}

export function clampCropRect(rect: CropRect, minSize = 0.05): CropRect {
  const width = Math.max(minSize, Math.min(1, rect.width));
  const height = Math.max(minSize, Math.min(1, rect.height));
  const x = Math.max(0, Math.min(1 - width, rect.x));
  const y = Math.max(0, Math.min(1 - height, rect.y));
  return { x, y, width, height };
}

export function computeSavingsPercent(originalSize: number, outputSize: number): number {
  if (originalSize <= 0) return 0;
  return Math.round(((originalSize - outputSize) / originalSize) * 100);
}

export function computeTargetDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth?: number,
): { width: number; height: number } {
  if (!maxWidth || maxWidth <= 0 || sourceWidth <= maxWidth) {
    return { width: Math.max(1, Math.round(sourceWidth)), height: Math.max(1, Math.round(sourceHeight)) };
  }
  const scale = maxWidth / sourceWidth;
  return {
    width: Math.max(1, Math.round(maxWidth)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

export async function processImageFile(
  file: File,
  options: ImageTransformOptions,
): Promise<ProcessedImageResult> {
  const bitmap = await createImageBitmap(file);
  try {
    const rotation = options.rotation ?? 0;
    const rotated = rotation === 90 || rotation === 270;
    const orientedW = rotated ? bitmap.height : bitmap.width;
    const orientedH = rotated ? bitmap.width : bitmap.height;

    // Step 1: draw rotated & flipped onto intermediate canvas
    const orientedCanvas = document.createElement('canvas');
    orientedCanvas.width = orientedW;
    orientedCanvas.height = orientedH;
    const octx = orientedCanvas.getContext('2d');
    if (!octx) {
      throw new Error('Não foi possível inicializar o canvas de imagem.');
    }

    octx.translate(orientedW / 2, orientedH / 2);
    if (rotation !== 0) {
      octx.rotate((rotation * Math.PI) / 180);
    }
    octx.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1);
    octx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);

    // Step 2: apply normalized crop + optional maxWidth resize
    const crop = clampCropRect(options.crop ?? { x: 0, y: 0, width: 1, height: 1 });
    const sx = Math.round(crop.x * orientedW);
    const sy = Math.round(crop.y * orientedH);
    const sw = Math.max(1, Math.round(crop.width * orientedW));
    const sh = Math.max(1, Math.round(crop.height * orientedH));

    const { width: outW, height: outH } = computeTargetDimensions(sw, sh, options.maxWidth);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Não foi possível inicializar o canvas de saída.');
    }

    if (options.format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(orientedCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao exportar a imagem.'))),
        options.format,
        options.format === 'image/png' ? undefined : options.quality,
      );
    });

    const ext = formatToExtension(options.format);
    return {
      blob,
      filename: `${stripExtension(file.name)}.${ext}`,
      width: outW,
      height: outH,
      originalSize: file.size,
      outputSize: blob.size,
      savingsPercent: computeSavingsPercent(file.size, blob.size),
    };
  } finally {
    bitmap.close();
  }
}
