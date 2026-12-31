import { useState } from 'react';
import { ComposerView } from './composer/ComposerView';
import { HeatmapView } from './views/HeatmapView';
import { SettingsSheet } from './views/SettingsSheet';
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
          className={`flex flex-1 flex-col items-center py-3 text-sm font-medium ${tab === 'timeline' ? 'text-accent' : 'text-text-tertiary'}`}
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
          className={`flex flex-1 flex-col items-center py-3 text-sm font-medium ${tab === 'heatmap' ? 'text-accent' : 'text-text-tertiary'}`}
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
