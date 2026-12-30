import { useState } from 'react';
import { ComposerView } from './composer/ComposerView';
import { HeatmapView } from './views/HeatmapView';
import { TimelineView } from './views/TimelineView';

type Tab = 'timeline' | 'heatmap';

interface ComposerState {
  mealId?: string;
}

export function App() {
  const [tab, setTab] = useState<Tab>('timeline');
  const [showSettings, setShowSettings] = useState(false);
  const [composer, setComposer] = useState<ComposerState | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  function closeComposer() {
    setComposer(null);
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="flex h-full flex-col bg-bg text-text">
      <header
        className="flex shrink-0 items-center justify-between px-4"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <h1 className="py-3 text-lg font-semibold">DietLog</h1>
        <button
          type="button"
          aria-label="设置"
          className="rounded-full px-3 py-2 text-sm text-accent active:opacity-60"
          onClick={() => setShowSettings(true)}
        >
          设置
        </button>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'timeline' ? <TimelineView onEdit={(id) => setComposer({ mealId: id })} refreshKey={refreshKey} /> : <HeatmapView />}
      </main>

      <nav
        className="flex shrink-0 items-end justify-around border-t border-separator bg-bg px-2"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <button
          type="button"
          aria-label="时间轴"
          aria-current={tab === 'timeline' ? 'page' : undefined}
          className={`flex flex-1 flex-col items-center py-3 text-xs ${tab === 'timeline' ? 'text-accent' : 'text-text-tertiary'}`}
          onClick={() => setTab('timeline')}
        >
          时间轴
        </button>
        <button
          type="button"
          aria-label="新增记录"
          className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-3xl font-light text-white active:opacity-80"
          onClick={() => setComposer({})}
        >
          +
        </button>
        <button
          type="button"
          aria-label="热力图"
          aria-current={tab === 'heatmap' ? 'page' : undefined}
          className={`flex flex-1 flex-col items-center py-3 text-xs ${tab === 'heatmap' ? 'text-accent' : 'text-text-tertiary'}`}
          onClick={() => setTab('heatmap')}
        >
          热力图
        </button>
      </nav>

      {composer && <ComposerView mealId={composer.mealId} onClose={closeComposer} />}

      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
    </div>
  );
}

function SettingsSheet({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-label="设置"
        className="w-full rounded-t-[20px] bg-surface p-6"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">设置</h2>
        <p className="mt-4 text-sm text-text-secondary">同步功能即将推出。</p>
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
