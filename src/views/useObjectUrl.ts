import { useEffect, useMemo } from 'react';

/**
 * 把 Blob 转成可在 <img> 中使用的 Object URL，blob 变化或组件卸载时自动释放。
 * blob 为 null 或 undefined 时返回 null。
 */
export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  return url;
}
