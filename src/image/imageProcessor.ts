const MAX_FULL_EDGE = 1440;
const MAX_THUMB_EDGE = 320;
const FULL_QUALITY = 0.8;
const THUMB_QUALITY = 0.72;

function targetSize(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

async function decode(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob, { imageOrientation: 'from-image' });
}

async function encode(bitmap: ImageBitmap, maxEdge: number, quality: number): Promise<Blob> {
  const { width, height } = targetSize(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('canvas 2d context unavailable');
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('canvas toBlob failed'))),
      'image/jpeg',
      quality,
    );
  });
}

export interface ProcessedImage {
  fullBlob: Blob;
  thumbBlob: Blob;
  width: number;
  height: number;
}

export interface ImageProcessor {
  process(file: Blob): Promise<ProcessedImage>;
  generateThumbnail(fullBlob: Blob): Promise<Blob>;
}

export function createImageProcessor(): ImageProcessor {
  async function process(file: Blob): Promise<ProcessedImage> {
    const source = await decode(file);
    const { width, height } = targetSize(source.width, source.height, MAX_FULL_EDGE);
    const fullBlob = await encode(source, MAX_FULL_EDGE, FULL_QUALITY);
    source.close();

    const thumbBlob = await generateThumbnail(fullBlob);
    return { fullBlob, thumbBlob, width, height };
  }

  async function generateThumbnail(fullBlob: Blob): Promise<Blob> {
    const bitmap = await decode(fullBlob);
    try {
      return await encode(bitmap, MAX_THUMB_EDGE, THUMB_QUALITY);
    } finally {
      bitmap.close();
    }
  }

  return { process, generateThumbnail };
}
