import { useEffect, useRef, useState } from 'react';
import { createMealRepository } from '../db/mealRepository';
import { MEAL_TYPES, MEAL_TYPE_LABELS, MAX_IMAGES_PER_MEAL, type MealType } from '../types';
import { defaultMealType } from './defaultMealType';
import { saveMeal, type PendingImage } from './saveMeal';
import { useExistingImages } from './useExistingImages';
import { usePendingImages } from './usePendingImages';

export interface ComposerProps {
  /** 传入则为编辑态。 */
  mealId?: string;
  onClose: () => void;
}

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocalValue(value: string): Date {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function ComposerView({ mealId, onClose }: ComposerProps) {
  const editing = mealId !== undefined;
  const [mealType, setMealType] = useState<MealType>(() => defaultMealType());
  const [note, setNote] = useState('');
  const [eatenAt, setEatenAt] = useState(() => toDatetimeLocalValue(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** 编辑态下仍然保留的已有图片键；用户在编辑页删除已有图片时从这里移除。 */
  const [keptKeys, setKeptKeys] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingImages = useExistingImages(keptKeys);
  const pending = usePendingImages(keptKeys.length);

  useEffect(() => {
    if (!mealId) return;
    let cancelled = false;
    (async () => {
      const db = await import('../db/schema');
      const record = await (await db.openDietLogDB()).get('meals', mealId);
      if (cancelled || !record) return;
      setMealType(record.mealType);
      setNote(record.note);
      setEatenAt(toDatetimeLocalValue(new Date(record.eatenAt)));
      setKeptKeys(record.imageKeys);
    })();
    return () => {
      cancelled = true;
    };
  }, [mealId]);

  const totalImages = keptKeys.length + pending.images.length;

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await saveMeal({
        mealId,
        eatenAt: fromDatetimeLocalValue(eatenAt),
        mealType,
        note: note.trim(),
        newImages: pending.images,
        keptImageKeys: keptKeys,
      });
      onClose();
    } catch {
      setError('保存失败，请重试');
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!mealId || !window.confirm('删除这条记录？')) return;
    setSaving(true);
    try {
      const repo = await createMealRepository();
      await repo.softDeleteMeal(mealId);
      onClose();
    } catch {
      setError('删除失败，请重试');
      setSaving(false);
    }
  }

  function removeExistingImage(imageKey: string) {
    setKeptKeys((prev) => prev.filter((k) => k !== imageKey));
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg">
      <header
        className="flex shrink-0 items-center justify-between border-b border-separator px-4"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <button type="button" className="py-3 text-base text-accent active:opacity-60" onClick={onClose}>
          取消
        </button>
        <h2 className="text-base font-semibold">{editing ? '编辑记录' : '新增记录'}</h2>
        <button
          type="button"
          className="py-3 text-base font-semibold text-accent active:opacity-60 disabled:opacity-40"
          onClick={handleSave}
          disabled={saving || pending.busy}
        >
          保存
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-8">
        <div className="mt-4 flex flex-wrap gap-2">
          {MEAL_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={mealType === t}
              className={`rounded-full px-4 py-2 text-sm ${
                mealType === t ? 'bg-accent text-white' : 'bg-surface text-text'
              }`}
              onClick={() => setMealType(t)}
            >
              {MEAL_TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <label className="mt-6 block text-sm text-text-tertiary">用餐时间</label>
        <input
          type="datetime-local"
          value={eatenAt}
          onChange={(e) => setEatenAt(e.target.value)}
          className="mt-1 w-full rounded-[12px] bg-surface px-3 py-3 text-base text-text"
        />

        <label className="mt-6 block text-sm text-text-tertiary">备注</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="吃了什么"
          rows={3}
          className="mt-1 w-full resize-none rounded-[12px] bg-surface px-3 py-3 text-base text-text"
        />

        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm text-text-tertiary">图片</span>
          <span className="text-xs text-text-tertiary">{totalImages}/{MAX_IMAGES_PER_MEAL}</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {existingImages.map((img) => (
            <div key={img.imageKey} className="relative aspect-square overflow-hidden rounded-[12px] bg-surface-muted">
              <img src={img.thumbUrl} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="删除已有图片"
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-sm text-white"
                onClick={() => removeExistingImage(img.imageKey)}
              >
                ×
              </button>
            </div>
          ))}
          {pending.images.map((img, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-[12px] bg-surface-muted">
              <img src={URL.createObjectURL(img.thumbBlob)} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="删除图片"
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-sm text-white"
                onClick={() => pending.removeAt(i)}
              >
                ×
              </button>
            </div>
          ))}
          {pending.remaining > 0 && (
            <button
              type="button"
              aria-label="添加图片"
              className="flex aspect-square items-center justify-center rounded-[12px] bg-surface text-2xl text-text-tertiary"
              onClick={() => fileInputRef.current?.click()}
            >
              +
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void pending.addFiles(e.target.files ?? []);
            e.target.value = '';
          }}
        />

        {(error ?? pending.error) && (
          <p className="mt-4 text-sm text-danger" role="alert">
            {error ?? pending.error}
          </p>
        )}

        {editing && (
          <button
            type="button"
            className="mt-8 w-full rounded-[12px] bg-surface py-3 text-center text-base text-danger active:opacity-60"
            onClick={handleDelete}
            disabled={saving}
          >
            删除记录
          </button>
        )}
      </div>
    </div>
  );
}

export type { PendingImage };
