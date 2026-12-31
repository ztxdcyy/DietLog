import { useEffect, useState } from 'react';
import { getStorageEstimate, type StorageEstimate } from '../storage/getStorageEstimate';
import { getStorageUsage, type StorageUsage } from '../storage/getStorageUsage';

export interface LoadedStorage {
  usage: StorageUsage;
  estimate: StorageEstimate | null;
}

/** 打开设置时统计一次；refreshKey 变化时重新统计。 */
export function useStorageUsage(refreshKey: number): LoadedStorage | null {
  const [data, setData] = useState<LoadedStorage | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [usage, estimate] = await Promise.all([getStorageUsage(), getStorageEstimate()]);
      if (!cancelled) setData({ usage, estimate });
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return data;
}
