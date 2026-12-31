import { useEffect, useState } from 'react';
import { getStorageUsage, type StorageUsage } from '../storage/getStorageUsage';

/** 打开设置时统计一次；refreshKey 变化时重新统计。 */
export function useStorageUsage(refreshKey: number): StorageUsage | null {
  const [usage, setUsage] = useState<StorageUsage | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const next = await getStorageUsage();
      if (!cancelled) setUsage(next);
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return usage;
}
