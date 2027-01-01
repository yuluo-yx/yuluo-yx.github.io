import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, MouseEvent, PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { FiMaximize, FiMinus, FiPlus, FiX, FiZoomIn } from 'react-icons/fi';
import { changeView, maxScale } from '../../utils/imageZoom';
import type { ImageView, Point, Size } from '../../utils/imageZoom';

type ImageProps = Pick<ComponentProps<'img'>, 'src' | 'alt' | 'title'> & { linked: boolean };
type Preview = Size & { src: string; initial: ImageView };

export default function MarkdownImage({ src, alt = '', title, linked }: ImageProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  const open = (event: MouseEvent<HTMLButtonElement>) => {
    const image = imageRef.current;
    if (!image?.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    // 首次放大到正文显示尺寸的两倍，键盘打开时以图片中心为准。
    setPreview({
      src: image.currentSrc,
      width: image.naturalWidth,
      height: image.naturalHeight,
      initial: {
        scale: 2 * rect.width / image.naturalWidth,
        x: event.detail ? 2 * (rect.left + rect.width / 2 - event.clientX) : 0,
        y: event.detail ? 2 * (rect.top + rect.height / 2 - event.clientY) : 0,
      },
    });
  };

  const image = (
    <img ref={imageRef} src={src} alt={alt} title={title} loading="lazy" className="max-w-full h-auto rounded-lg shadow-lg" />
  );
  return (
    <span className="my-8 flex flex-col items-center">
      {linked || !src ? image : (
        <button
          type="button" aria-haspopup="dialog" aria-label={alt ? `Enlarge image: ${alt}` : 'Enlarge image'}
          className="group relative max-w-full cursor-zoom-in rounded-lg focus-visible:outline-offset-4 focus-visible:outline-primary"
          onClick={open}
        >
          {image}
          <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/65 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
            <FiZoomIn aria-hidden="true" />
          </span>
        </button>
      )}
      {alt && <span className="mt-2 text-sm italic text-gray-500 dark:text-gray-400">{alt}</span>}
      {preview && createPortal(
        <ImagePreview image={preview} alt={alt} onClose={() => setPreview(null)} />,
        document.body,
      )}
    </span>
  );
}

const control = 'flex size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-white aria-disabled:opacity-35 aria-disabled:hover:bg-transparent';
const panKeys: Record<string, Point> = {
  ArrowLeft: { x: 100, y: 0 },
  ArrowRight: { x: -100, y: 0 },
  ArrowUp: { x: 0, y: 100 },
  ArrowDown: { x: 0, y: -100 },
};

function ImagePreview({ image, alt, onClose }: { image: Preview; alt: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const [view, setView] = useState({ ...image.initial, minimum: 0 });

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const frame = frameRef.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();

    const resize = () => {
      const bounds = frame.getBoundingClientRect();
      // 旋转屏幕时，整图仍然适屏，局部查看则保持当前倍率。
      setView(current => changeView(image, bounds, current, current.scale === current.minimum ? 0 : current.scale));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame);

    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = frame.getBoundingClientRect();
      const anchor = relativePoint(event, bounds);
      const factor = Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.003);
      setView(current => changeView(image, bounds, current, current.scale * factor, anchor));
    };
    frame.addEventListener('wheel', wheel, { passive: false });
    return () => {
      frame.removeEventListener('wheel', wheel);
      observer.disconnect();
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, [image]);

  const move = (event: PointerEvent<HTMLImageElement>) => {
    const active = pointers.current;
    const previous = active.get(event.pointerId);
    if (!previous) return;
    const bounds = frameRef.current!.getBoundingClientRect();
    const point = relativePoint(event, bounds);
    active.set(event.pointerId, point);
    // 双指缩放时，另一根手指就是本次移动的固定锚点。
    const other = [...active.values()].find(value => value !== point);
    if (other) {
      const distance = (p: Point) => Math.hypot(p.x - other.x, p.y - other.y);
      const factor = distance(point) / Math.max(1, distance(previous));
      setView(current => changeView(image, bounds, current, current.scale * factor, other));
    } else {
      setView(current => changeView(image, bounds, current, current.scale, previous, point));
    }
  };

  const zoom = (scale: number) => {
    const bounds = frameRef.current!.getBoundingClientRect();
    setView(current => changeView(image, bounds, current, scale));
  };

  return (
    <dialog
      ref={dialogRef} aria-label={alt || 'Image preview'} onCancel={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-transparent p-0 text-white backdrop:bg-black/90 backdrop:backdrop-blur-sm open:flex"
      onClick={event => {
        if (event.target === event.currentTarget || event.target === frameRef.current) onClose();
      }}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === '+' || event.key === '=') zoom(view.scale * 1.5);
        if (event.key === '-') zoom(view.scale / 1.5);
        if (event.key === '0') zoom(view.minimum);
        const delta = panKeys[event.key];
        if (delta) {
          event.preventDefault();
          const bounds = frameRef.current!.getBoundingClientRect();
          setView(current => changeView(image, bounds, current, current.scale, undefined, delta));
        }
      }}
    >
      <div className="flex shrink-0 items-center justify-end gap-2 px-2 py-2 sm:px-5">
        <span className="mr-auto truncate text-sm font-medium text-white/85">{alt}</span>
        <div className="flex items-center rounded-full border border-white/15 bg-zinc-900/90">
          <button
            type="button" className={control} title="Zoom out (-)" aria-label="Zoom out"
            aria-disabled={view.scale <= view.minimum} onClick={() => zoom(view.scale / 1.5)}
          >
            <FiMinus />
          </button>
          <button
            type="button" className={`${control} w-16 text-sm tabular-nums`} title="Actual size"
            aria-label="Actual size" onClick={() => zoom(1)}
          >
            {Math.round(view.scale * 100)}%
          </button>
          <button
            type="button" className={control} title="Zoom in (+)" aria-label="Zoom in"
            aria-disabled={view.scale >= maxScale} onClick={() => zoom(view.scale * 1.5)}
          >
            <FiPlus />
          </button>
          <span className="h-5 w-px bg-white/20" />
          <button type="button" className={control} title="Fit to screen (0)" aria-label="Fit to screen" onClick={() => zoom(view.minimum)}>
            <FiMaximize />
          </button>
        </div>
        <button type="button" className={`${control} shrink-0 bg-white/10`} title="Close (Esc)" aria-label="Close preview" onClick={onClose}>
          <FiX size={20} />
        </button>
      </div>
      <div ref={frameRef} className="mx-2 mb-2 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-sm sm:mx-5 sm:mb-5">
        <img
          src={image.src} alt={alt} draggable={false} decoding="sync"
          className={`max-w-none shrink-0 touch-none select-none rounded-sm bg-white ${view.scale > view.minimum ? 'cursor-grab active:cursor-grabbing' : ''}`}
          style={{
            width: image.width * view.scale,
            height: image.height * view.scale,
            transform: `translate(${view.x}px, ${view.y}px)`,
          }}
          onPointerDown={event => {
            if (event.button !== 0 || pointers.current.size >= 2) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointers.current.set(event.pointerId, relativePoint(event, frameRef.current!.getBoundingClientRect()));
          }}
          onPointerMove={move}
          onLostPointerCapture={event => pointers.current.delete(event.pointerId)}
        />
      </div>
    </dialog>
  );
}

function relativePoint(event: { clientX: number; clientY: number }, bounds: DOMRect): Point {
  return { x: event.clientX - bounds.left - bounds.width / 2, y: event.clientY - bounds.top - bounds.height / 2 };
}
