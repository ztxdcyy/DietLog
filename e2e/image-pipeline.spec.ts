import { expect, test } from '@playwright/test';

/**
 * 在真实浏览器中验证图片压缩管线。
 * Node 环境没有 Canvas，所以 Image Pipeline Smoke 必须在这里跑。
 * base 路径由测试侧通过 Vite 的 import.meta.env.BASE_URL 注入，避免探测 DOM。
 */
test('image processor downsizes large image to 1440px and derives a 320px thumbnail', async ({ page }) => {
  await page.goto('/');

  const base = '/DietLog/';
  const result = await page.evaluate(async (moduleUrl: string) => {
    function makeSample(width: number, height: number): Promise<Blob> {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#3a7bd5';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(width / 4, height / 4, width / 2, height / 2);
      return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
      );
    }

    interface ProcessedImage {
      fullBlob: Blob;
      thumbBlob: Blob;
      width: number;
      height: number;
    }
    interface ImageProcessor {
      process(file: Blob): Promise<ProcessedImage>;
    }

    const module = (await import(moduleUrl)) as { createImageProcessor(): ImageProcessor };
    const processor = module.createImageProcessor();

    async function dims(blob: Blob): Promise<{ width: number; height: number; type: string }> {
      const bmp = await createImageBitmap(blob);
      const out = { width: bmp.width, height: bmp.height, type: blob.type };
      bmp.close();
      return out;
    }

    const large = await processor.process(await makeSample(3000, 2000));
    const small = await processor.process(await makeSample(800, 600));

    return {
      largeFull: await dims(large.fullBlob),
      largeThumb: await dims(large.thumbBlob),
      largeMeta: { width: large.width, height: large.height },
      smallFull: await dims(small.fullBlob),
    };
  }, `${base}src/image/imageProcessor.ts`);

  expect(result.largeFull.width).toBe(1440);
  expect(result.largeFull.height).toBe(960);
  expect(result.largeFull.type).toBe('image/jpeg');
  expect(result.largeMeta).toEqual({ width: 1440, height: 960 });

  expect(result.largeThumb.width).toBe(320);
  expect(result.largeThumb.height).toBe(Math.round(320 * (960 / 1440)));
  expect(result.largeThumb.type).toBe('image/jpeg');

  expect(result.smallFull).toEqual({ width: 800, height: 600, type: 'image/jpeg' });
});
