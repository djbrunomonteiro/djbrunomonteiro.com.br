export type PdfPageSize = 'fit' | 'a4' | 'letter';
export type PdfImageFormat = 'image/png' | 'image/jpeg' | 'image/webp';
export type PdfRotation = 0 | 90 | 180 | 270;

export interface RenderedPdfPage {
  readonly pageNumber: number;
  readonly filename: string;
  readonly previewUrl: string;
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
}

/**
 * Parses a human-readable 1-based page range like "1-3, 5, 7-9" into 0-based indices.
 */
export function parsePageRange(spec: string, totalPages: number): number[] {
  if (totalPages <= 0) {
    throw new Error('O PDF não possui páginas.');
  }

  const trimmed = spec.trim();
  if (!trimmed) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  const indices: number[] = [];
  const seen = new Set<number>();
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        throw new Error(`Intervalo "${part}" está fora do limite (1 a ${totalPages}).`);
      }
      const step = start <= end ? 1 : -1;
      for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
        if (!seen.has(p - 1)) {
          seen.add(p - 1);
          indices.push(p - 1);
        }
      }
      continue;
    }

    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > totalPages) {
        throw new Error(`Página ${page} está fora do limite (1 a ${totalPages}).`);
      }
      if (!seen.has(page - 1)) {
        seen.add(page - 1);
        indices.push(page - 1);
      }
      continue;
    }

    throw new Error(`Intervalo inválido: "${part}". Use o formato ex: 1-3, 5, 8-10.`);
  }

  if (indices.length === 0) {
    throw new Error('Nenhuma página selecionada.');
  }

  return indices;
}

async function fileToImageBytesForPdf(
  file: File,
): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg' }> {
  const mime = file.type.toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'jpg' };
  }
  if (mime === 'image/png') {
    return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'png' };
  }

  // Convert WebP / GIF / BMP / AVIF to PNG via Canvas
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Não foi possível inicializar o canvas para converter a imagem.');
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Falha ao converter imagem para PNG.'))),
      'image/png',
    );
  });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: 'png' };
}

export async function imagesToPdf(
  files: readonly File[],
  pageSize: PdfPageSize,
  marginPt: number,
): Promise<Uint8Array> {
  const { PDFDocument } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const { bytes, kind } = await fileToImageBytesForPdf(file);
    const embedded =
      kind === 'jpg' ? await pdfDoc.embedJpg(bytes) : await pdfDoc.embedPng(bytes);

    const imgW = embedded.width;
    const imgH = embedded.height;

    let pageW = imgW + marginPt * 2;
    let pageH = imgH + marginPt * 2;

    if (pageSize === 'a4') {
      const isLandscape = imgW > imgH;
      pageW = isLandscape ? 841.89 : 595.28;
      pageH = isLandscape ? 595.28 : 841.89;
    } else if (pageSize === 'letter') {
      const isLandscape = imgW > imgH;
      pageW = isLandscape ? 792 : 612;
      pageH = isLandscape ? 612 : 792;
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    const availW = Math.max(10, pageW - marginPt * 2);
    const availH = Math.max(10, pageH - marginPt * 2);
    const scale = Math.min(availW / imgW, availH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;

    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return pdfDoc.save();
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfs(files: readonly File[]): Promise<Uint8Array> {
  const { PDFDocument } = await import('pdf-lib');
  const merged = await PDFDocument.create();

  for (const file of files) {
    const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
  }

  return merged.save();
}

export async function extractAndRotatePdf(
  file: File,
  pageRangeSpec: string,
  rotation: PdfRotation,
): Promise<Uint8Array> {
  const { PDFDocument, degrees } = await import('pdf-lib');
  const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const indices = parsePageRange(pageRangeSpec, src.getPageCount());
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, indices);

  for (const page of copied) {
    if (rotation !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + rotation) % 360));
    }
    out.addPage(page);
  }

  return out.save();
}

async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/assets/pdf.worker.min.mjs';
  return pdfjs;
}

export async function pdfToImages(
  file: File,
  format: PdfImageFormat,
  scale: number,
  quality: number,
  baseName: string,
  onProgress?: (current: number, total: number) => void,
): Promise<RenderedPdfPage[]> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';
  const results: RenderedPdfPage[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    onProgress?.(pageNum, pdf.numPages);
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Não foi possível criar contexto 2D para renderizar o PDF.');
    }

    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Falha ao exportar página ${pageNum}.`))),
        format,
        quality,
      );
    });

    const previewUrl = URL.createObjectURL(blob);
    results.push({
      pageNumber: pageNum,
      filename: `${baseName}-pagina-${String(pageNum).padStart(2, '0')}.${ext}`,
      previewUrl,
      blob,
      width: canvas.width,
      height: canvas.height,
    });
  }

  return results;
}

export async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const chunks: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    chunks.push(`--- Página ${pageNum} ---\n${lines}`);
  }

  return chunks.join('\n\n');
}
