import { useState } from 'react';
import { formatBytes } from '../storage/formatBytes';
import { useStorageUsage } from '../storage/useStorageUsage';

export interface SettingsSheetProps {
  onClose: () => void;
}

export function SettingsSheet({ onClose }: SettingsSheetProps) {
  const [refreshKey, setRefreshKey] = useState(0);
  const data = useStorageUsage(refreshKey);

  const quotaPercent =
    data?.estimate && data.estimate.quota > 0 ? Math.min(100, (data.estimate.usage / data.estimate.quota) * 100) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-label="设置"
        className="w-full rounded-t-[20px] bg-surface p-6"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">设置</h2>
          <button
            type="button"
            aria-label="刷新存储占用"
            className="rounded-full px-3 py-1.5 text-sm text-accent active:opacity-60"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            刷新
          </button>
        </div>

        <section aria-label="存储占用" className="mt-5">
          <h3 className="text-sm font-medium text-text-secondary">存储占用</h3>

          {!data ? (
            <p className="mt-3 text-sm text-text-tertiary">正在计算…</p>
          ) : (
            <>
              <p className="mt-2 text-3xl font-semibold tabular-nums" data-testid="storage-total">
                {formatBytes(data.usage.total.bytes)}
              </p>

              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center justify-between">
                  <span className="text-text-secondary">图片</span>
                  <span className="tabular-nums text-text" data-testid="storage-images">
                    {formatBytes(data.usage.images.bytes)}
                    <span className="ml-2 text-xs text-text-tertiary">{data.usage.images.count} 张</span>
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="text-text-secondary">记录与同步队列</span>
                  <span className="tabular-nums text-text" data-testid="storage-records">
                    {formatBytes(data.usage.meals.bytes + data.usage.outbox.bytes + data.usage.meta.bytes)}
                    <span className="ml-2 text-xs text-text-tertiary">{data.usage.meals.count} 条</span>
                  </span>
                </li>
              </ul>

              {data.estimate && quotaPercent !== null && (
                <div className="mt-5" data-testid="storage-quota">
                  <div className="flex items-center justify-between text-xs text-text-tertiary">
                    <span>浏览器存储配额</span>
                    <span className="tabular-nums">
                      {formatBytes(data.estimate.usage)} / {formatBytes(data.estimate.quota)}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(quotaPercent)}
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted"
                  >
                    <div className="h-full rounded-full bg-accent" style={{ width: `${quotaPercent}%` }} />
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <p className="mt-5 text-sm text-text-tertiary">同步功能即将推出。</p>

        <button
          type="button"
          className="mt-6 w-full rounded-full bg-surface-muted py-3 text-center text-base font-medium active:opacity-60"
          onClick={onClose}
        >
          关闭
        </button>
      </div>
    </div>
  );
}
