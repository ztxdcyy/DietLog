import { MEAL_TYPE_LABELS, type MealRecord } from '../types';
import { Thumbnail } from './TimelineThumbnail';

export interface MealRowProps {
  meal: MealRecord;
  onEdit: (mealId: string) => void;
  onOpenImage: (imageKeys: string[], index: number) => void;
}

function timeOf(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 根据图片数量返回网格列数：1 张通栏 4:3，2 张两列，3 张三列，4 张 2×2。 */
function imageGridClass(count: number): string {
  if (count === 1) return 'grid-cols-1';
  if (count === 2) return 'grid-cols-2';
  if (count === 3) return 'grid-cols-3';
  return 'grid-cols-2';
}

export function MealRow({ meal, onEdit, onOpenImage }: MealRowProps) {
  const count = meal.imageKeys.length;

  return (
    <li className="border-b border-separator last:border-b-0">
      <div className="px-4 py-3">
        <button
          type="button"
          className="flex w-full items-center gap-3 text-left active:opacity-60"
          onClick={() => onEdit(meal.id)}
        >
          <span className="shrink-0 text-sm text-accent">{MEAL_TYPE_LABELS[meal.mealType]}</span>
          <span className="shrink-0 text-sm text-text-tertiary">{timeOf(meal.eatenAt)}</span>
          <span className="min-w-0 flex-1 truncate text-base text-text">{meal.note || '（无备注）'}</span>
          {meal.syncStatus !== 'synced' && (
            <span aria-label="待同步" className="h-1.5 w-1.5 shrink-0 rounded-full bg-text-tertiary" />
          )}
        </button>

        {count > 0 && (
          <div className={`mt-2 grid gap-2 ${imageGridClass(count)}`} data-testid="meal-images" data-count={count}>
            {meal.imageKeys.map((key, i) => (
              <Thumbnail
                key={key}
                imageKey={key}
                className={count === 1 ? 'aspect-[4/3] rounded-[12px]' : 'aspect-square rounded-[10px]'}
                onOpen={() => onOpenImage(meal.imageKeys, i)}
              />
            ))}
          </div>
        )}
      </div>
    </li>
  );
}
