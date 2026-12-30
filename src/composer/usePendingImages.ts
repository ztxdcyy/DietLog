import { useCallback, useState } from 'react';
import { createImageProcessor } from '../image/imageProcessor';
import { MAX_IMAGES_PER_MEAL } from '../types';
import type { PendingImage } from './saveMeal';

const processor = createImageProcessor();

/** 管理暂存图片：选图后立即压缩并保存在内存中，保存前不写入 IndexedDB。 */
export function usePendingImages(initialCount: number) {
  const [images, setImages] = useState<PendingImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remaining = MAX_IMAGES_PER_MEAL - initialCount - images.length;

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      if (list.length > remaining) {
        setError(`最多 ${MAX_IMAGES_PER_MEAL} 张图片`);
        return;
      }
      setError(null);
      setBusy(true);
      try {
        const processed = await Promise.all(list.map((f) => processor.process(f)));
        setImages((prev) => [...prev, ...processed]);
      } catch {
        setError('图片处理失败，请换一张试试');
      } finally {
        setBusy(false);
      }
    },
    [remaining],
  );

  const removeAt = useCallback((index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  return { images, error, busy, remaining, addFiles, removeAt };
}
