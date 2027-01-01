export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type ImageView = Point & { scale: number };

export const maxScale = 4;

// 坐标以预览区中心为原点。缩放时保持指针下的图像位置，平移时让图像跟随指针。
export function changeView(
  image: Size,
  frame: Size,
  view: ImageView,
  scale: number,
  from: Point = { x: 0, y: 0 },
  to = from,
) {
  const minimum = Math.min(1, frame.width / image.width, frame.height / image.height);
  const next = Math.max(minimum, Math.min(maxScale, scale));
  const offset = (axis: 'x' | 'y', dimension: 'width' | 'height') => {
    const limit = (image[dimension] * next - frame[dimension]) / 2;
    if (limit <= 0) return 0;
    const value = to[axis] + (view[axis] - from[axis]) * next / view.scale;
    return Math.max(-limit, Math.min(limit, value));
  };
  return { scale: next, minimum, x: offset('x', 'width'), y: offset('y', 'height') };
}
