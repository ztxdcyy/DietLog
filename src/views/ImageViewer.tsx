import { useEffect, useRef, useState } from 'react';
import { createImageStore } from '../db/imageStore';
import { useObjectUrl } from './useObjectUrl';

export interface ImageViewerProps {
  /** 当前这一餐的全部图片键，按顺序展示。 */
  imageKeys: string[];
  /** 打开时显示的图片下标。 */
  initialIndex: number;
  onClose: () => void;
}

  /** 手指移动超过该距离才认定为滑动，在此之前抬起视为点击。 */
  const TAP_SLOP = 10;
  /** 横向滑动超过屏幕宽度的该比例时切换，否则回弹。用户 2027-01-01 反馈 25% 阻力偏大，降为 15%。 */
  const SWIPE_RATIO = 0.15;
  /** 切换动画时长（毫秒）。 */
  const TRANSITION_MS = 220;
  /** 快速起步、缓慢收尾，让归位与切换更顺滑。 */
  const TRANSITION_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

interface Point {
  x: number;
  y: number;
}

export function ImageViewer({ imageKeys, initialIndex, onClose }: ImageViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const [blobs, setBlobs] = useState<(Blob | null)[]>(() => imageKeys.map(() => null));
  const [drag, setDrag] = useState<Point | null>(null);
  const [animating, setAnimating] = useState(false);
  const startRef = useRef<Point | null>(null);
  const dragRef = useRef<Point | null>(null);
  const movedRef = useRef(false);

  /** 一次读取全部图片，切换时无需等待数据库。 */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const store = await createImageStore();
      const records = await Promise.all(imageKeys.map((key) => store.getImage(key)));
      if (!cancelled) setBlobs(records.map((r) => r?.fullBlob ?? null));
    })();
    return () => {
      cancelled = true;
    };
  }, [imageKeys]);

  function resetDrag() {
    startRef.current = null;
    dragRef.current = null;
    movedRef.current = false;
    setDrag(null);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (animating) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = startRef.current;
    if (!start) return;
    const next = { x: e.clientX - start.x, y: e.clientY - start.y };
    if (!movedRef.current && Math.hypot(next.x, next.y) < TAP_SLOP) return;
    movedRef.current = true;
    dragRef.current = next;
    setDrag(next);
  }

  function handlePointerUp() {
    const d = dragRef.current;
    const moved = movedRef.current;
    resetDrag();
    if (!moved || !d) return;
    const width = window.innerWidth;
    // 只有横向为主的滑动才切换，纵向滑动忽略，不触发关闭
    if (Math.abs(d.x) > Math.abs(d.y) && Math.abs(d.x) > width * SWIPE_RATIO) {
      if (d.x < 0 && index < imageKeys.length - 1) setIndex(index + 1);
      else if (d.x > 0 && index > 0) setIndex(index - 1);
    }
    setAnimating(true);
  }

  /** 动画结束后复位，期间忽略新的手势，避免动画中途被打断。 */
  useEffect(() => {
    if (!animating) return;
    const timer = window.setTimeout(() => setAnimating(false), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [animating]);

  function select(i: number) {
    if (i === index || animating) return;
    setIndex(i);
    setAnimating(true);
  }

  return (
    <div role="dialog" aria-label="查看大图" className="fixed inset-0 z-50 flex flex-col justify-end bg-overlay">
      <div className="flex flex-1 items-start justify-end px-4 pt-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }} onClick={onClose}>
        <button type="button" aria-label="关闭" className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-lg text-text">
          ×
        </button>
      </div>

      {/* touch-pan-y：横向滑动交给组件处理，避免 iOS 把它判定为页面滚动而中断手势 */}
      <div
        className="w-full rounded-t-[20px] bg-surface pb-4 touch-pan-y"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={resetDrag}
      >
        <div className="relative w-full overflow-hidden" style={{ height: 'min(62vh, 100vw * 4 / 3)' }}>
          {blobs.map((blob, i) => (
            <ViewerImage
              key={imageKeys[i]}
              blob={blob}
              offset={(i - index) * 100 + (drag ? (drag.x / window.innerWidth) * 100 : 0)}
              animate={animating && !drag}
            />
          ))}
        </div>

        {imageKeys.length > 1 && (
          <div className="mt-4 flex justify-center gap-2" role="tablist" aria-label="切换图片">
            {blobs.map((blob, i) => (
              <ThumbButton key={imageKeys[i]} blob={blob} active={i === index} disabled={animating} onSelect={() => select(i)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface ViewerImageProps {
  blob: Blob | null;
  /** 相对当前图片的横向偏移，单位为面板宽度的百分比。 */
  offset: number;
  animate: boolean;
}

function ViewerImage({ blob, offset, animate }: ViewerImageProps) {
  const url = useObjectUrl(blob);
  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{
        transform: `translateX(${offset}%)`,
        transition: animate ? `transform ${TRANSITION_MS}ms ${TRANSITION_EASE}` : 'none',
      }}
    >
      {url ? (
        <img src={url} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
      ) : (
        <p className="text-sm text-text-tertiary">图片不可用</p>
      )}
    </div>
  );
}

interface ThumbButtonProps {
  blob: Blob | null;
  active: boolean;
  disabled: boolean;
  onSelect: () => void;
}

function ThumbButton({ blob, active, disabled, onSelect }: ThumbButtonProps) {
  const url = useObjectUrl(blob);
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={`第 ${active ? '当前' : ''}图片`}
      disabled={disabled}
      className={`h-12 w-12 overflow-hidden rounded-[8px] bg-surface-muted ${active ? 'ring-2 ring-accent' : 'opacity-60'}`}
      onClick={onSelect}
    >
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
    </button>
  );
}
