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

/** 水平滑动超过该距离视为切换图片。 */
const SWIPE_THRESHOLD = 48;
/** 垂直下拉超过该距离视为关闭。 */
const DISMISS_THRESHOLD = 80;

interface DragState {
  x: number;
  y: number;
}

export function ImageViewer({ imageKeys, initialIndex, onClose }: ImageViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const [fullBlob, setFullBlob] = useState<Blob | null>(null);
  const url = useObjectUrl(fullBlob);
  const [drag, setDrag] = useState<DragState | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const key = imageKeys[index];
      if (!key) return;
      const store = await createImageStore();
      const record = await store.getImage(key);
      if (!cancelled) setFullBlob(record?.fullBlob ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [imageKeys, index]);

  function resetDrag() {
    startRef.current = null;
    dragRef.current = null;
    setDrag(null);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    startRef.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = startRef.current;
    if (!start) return;
    const next = { x: e.clientX - start.x, y: e.clientY - start.y };
    dragRef.current = next;
    setDrag(next);
  }

  function handlePointerUp() {
    const d = dragRef.current;
    resetDrag();
    if (!d) return;
    const horizontal = Math.abs(d.x);
    if (horizontal > SWIPE_THRESHOLD && horizontal > Math.abs(d.y)) {
      if (d.x < 0 && index < imageKeys.length - 1) {
        setIndex(index + 1);
      } else if (d.x > 0 && index > 0) {
        setIndex(index - 1);
      }
    } else if (d.y > DISMISS_THRESHOLD) {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-label="查看大图"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={resetDrag}
      onClick={onClose}
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          className="max-h-full max-w-full object-contain"
          style={drag ? { transform: `translate(${drag.x}px, ${drag.y}px)` } : undefined}
        />
      ) : (
        <p className="text-sm text-white/70">图片不可用</p>
      )}
    </div>
  );
}
