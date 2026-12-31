export interface StorageEstimate {
  usage: number;
  quota: number;
}

/** 封装 navigator.storage.estimate()；浏览器不支持或调用失败时返回 null。 */
export async function getStorageEstimate(): Promise<StorageEstimate | null> {
  const storage = navigator.storage;
  if (!storage || typeof storage.estimate !== 'function') return null;

  try {
    const estimate = await storage.estimate();
    if (typeof estimate.usage !== 'number' || typeof estimate.quota !== 'number') return null;
    return { usage: estimate.usage, quota: estimate.quota };
  } catch {
    return null;
  }
}
