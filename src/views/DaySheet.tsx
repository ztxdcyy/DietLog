import { useEffect, useRef, useState } from 'react';
import { createMealRepository } from '../db/mealRepository';
import type { MealRecord } from '../types';
import { MealRow } from './MealRow';
import { dateLabel } from './timelineUtils';

export interface DaySheetProps {
  dateKey: string;
  /** 每次变化时自增，保存、编辑、删除后重新读取当日记录。 */
  refreshKey: number;
  onClose: () => void;
  onEdit: (mealId: string) => void;
  onOpenImage: (imageKeys: string[], index: number) => void;
}

/** 下滑超过该距离时关闭面板。 */
const DISMISS_DISTANCE = 40;

export function DaySheet({ dateKey, refreshKey, onClose, onEdit, onOpenImage }: DaySheetProps) {
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const startY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const repo = await createMealRepository();
      const list = await repo.listMealsByDate(dateKey);
      if (cancelled) return;
      setMeals(list);
      // 当日记录全部删除后关闭面板
      if (list.length === 0) onClose();
    })();
    return () => {
      cancelled = true;
    };
  }, [dateKey, refreshKey, onClose]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    startY.current = e.clientY;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (startY.current === null) return;
    // 只跟随向下的拖动，向上拖动不产生位移
    setDragY(Math.max(0, e.clientY - startY.current));
  }

  function handlePointerUp() {
    if (dragY > DISMISS_DISTANCE) onClose();
    startY.current = null;
    setDragY(0);
  }

  return (
    <div role="dialog" aria-label="当日记录" className="fixed inset-0 z-50 flex items-end bg-overlay" onClick={onClose}>
      <div
        className="flex h-[70vh] w-full flex-col rounded-t-[20px] bg-surface"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom)',
          transform: dragY ? `translateY(${dragY}px)` : undefined,
          transition: dragY ? 'none' : 'transform 220ms ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex shrink-0 items-center justify-between px-6 pt-4 pb-2"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <h2 className="text-lg font-semibold">{dateLabel(dateKey)}</h2>
          <button
            type="button"
            aria-label="关闭"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-lg text-text active:opacity-60"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto">
          {meals.map((m) => (
            <MealRow key={m.id} meal={m} onEdit={onEdit} onOpenImage={onOpenImage} />
          ))}
        </ul>
      </div>
    </div>
  );
}
