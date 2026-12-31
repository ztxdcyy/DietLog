import { useEffect, useState } from 'react';
import { createImageStore } from '../db/imageStore';

export interface ExistingImage {
  imageKey: string;
  thumbUrl: string;
}

/**
 * 编辑态下加载已有图片的缩略图。
 * 只读取 thumbBlob 用于列表展示；fullBlob 在保存时不需要，避免一次性解码大图。
 */
export function useExistingImages(imageKeys: readonly string[]): ExistingImage[] {
  const [items, setItems] = useState<ExistingImage[]>([]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    (async () => {
      if (imageKeys.length === 0) {
        if (!cancelled) setItems([]);
        return;
      }
      const store = await createImageStore();
      const loaded: ExistingImage[] = [];
      for (const imageKey of imageKeys) {
        const record = await store.getImage(imageKey);
        if (record) {
          const url = URL.createObjectURL(record.thumbBlob);
          createdUrls.push(url);
          loaded.push({ imageKey, thumbUrl: url });
        }
      }
      if (!cancelled) setItems(loaded);
    })();

    return () => {
      cancelled = true;
      for (const url of createdUrls) URL.revokeObjectURL(url);
    };
  }, [imageKeys]);

  return items;
}
