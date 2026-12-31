import { useEffect, useState } from 'react';
import { createImageStore } from '../db/imageStore';
import { useObjectUrl } from './useObjectUrl';

export interface ThumbnailProps {
  imageKey: string;
  className?: string;
  onOpen: () => void;
}

/** 时间轴中的单张缩略图。本地缺失时显示占位色块。 */
export function Thumbnail({ imageKey, className, onOpen }: ThumbnailProps) {
  const [thumbBlob, setThumbBlob] = useState<Blob | null>(null);
  const url = useObjectUrl(thumbBlob);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const store = await createImageStore();
      const record = await store.getImage(imageKey);
      if (!cancelled) setThumbBlob(record?.thumbBlob ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [imageKey]);

  return (
    <button
      type="button"
      aria-label="查看大图"
      className={`overflow-hidden bg-surface-muted ${className ?? ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    >
      {url && <img src={url} alt="" draggable={false} className="h-full w-full object-cover" />}
    </button>
  );
}
