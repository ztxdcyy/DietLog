import { useCallback, useState } from 'react';
import { ComposerView } from './composer/ComposerView';
import { DaySheet } from './views/DaySheet';
import { HeatmapView } from './views/HeatmapView';
import { ImageViewer } from './views/ImageViewer';
import { SettingsSheet } from './views/SettingsSheet';
import { TimelineView } from './views/TimelineView';

type Tab = 'timeline' | 'heatmap';

interface ComposerState {
  mealId?: string;
}

interface ViewerState {
  imageKeys: string[];
  index: number;
}

export function App() {
  const [tab, setTab] = useState<Tab>('timeline');
  const [showSettings, setShowSettings] = useState(false);
  const [composer, setComposer] = useState<ComposerState | null>(null);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const [daySheet, setDaySheet] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const closeComposer = useCallback(() => {
    setComposer(null);
    setRefreshKey((k) => k + 1);
  }, []);

  const closeDaySheet = useCallback(() => setDaySheet(null), []);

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
        {tab === 'timeline' ? (
          <TimelineView
            onEdit={(id) => setComposer({ mealId: id })}
            onOpenImage={(imageKeys, index) => setViewer({ imageKeys, index })}
            refreshKey={refreshKey}
          />
        ) : (
          <HeatmapView refreshKey={refreshKey} selected={daySheet} onSelect={setDaySheet} />
        )}
      </main>

      <nav
        className="nav-bar relative z-10 flex shrink-0 items-stretch border-t border-separator bg-bg"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <button
          type="button"
          aria-label="时间轴"
          aria-current={tab === 'timeline' ? 'page' : undefined}
          className={`flex flex-1 items-center justify-center tab-label font-medium ${tab === 'timeline' ? 'text-accent' : 'text-text-tertiary'}`}
          onClick={() => setTab('timeline')}
        >
          时间轴
        </button>
        <button
          type="button"
          aria-label="新增记录"
          className="nav-plus absolute left-1/2 flex items-center justify-center rounded-full bg-accent text-white active:opacity-80"
          onClick={() => setComposer({})}
        >
          +
        </button>
        <button
          type="button"
          aria-label="热力图"
          aria-current={tab === 'heatmap' ? 'page' : undefined}
          className={`flex flex-1 items-center justify-center tab-label font-medium ${tab === 'heatmap' ? 'text-accent' : 'text-text-tertiary'}`}
          onClick={() => setTab('heatmap')}
        >
          热力图
        </button>
      </nav>

      {composer && <ComposerView mealId={composer.mealId} onClose={closeComposer} />}

      {viewer && (
        <ImageViewer imageKeys={viewer.imageKeys} initialIndex={viewer.index} onClose={() => setViewer(null)} />
      )}

      {daySheet && (
        <DaySheet
          dateKey={daySheet}
          refreshKey={refreshKey}
          onClose={closeDaySheet}
          onEdit={(id) => {
            setDaySheet(null);
            setComposer({ mealId: id });
          }}
          onOpenImage={(imageKeys, index) => {
            setDaySheet(null);
            setViewer({ imageKeys, index });
          }}
        />
      )}

      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
    </div>
  );
}
