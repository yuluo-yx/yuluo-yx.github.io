import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { FiMinus, FiPlus, FiMaximize } from 'react-icons/fi';
import type { KnowledgeGraph, KnowledgeNode } from '../../types/knowledgeGraph';
import { nodeTypeLabels } from '../../utils/knowledgeGraph';

type Camera = { x: number; y: number; zoom: number };

export default function KnowledgeGraphView({ graph, selectedId, currentId, highlighted, onSelect }: {
  graph: KnowledgeGraph;
  selectedId: string;
  currentId: string;
  highlighted: Set<string>;
  onSelect: (id: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(svg);
    const preventScroll = (event: WheelEvent) => event.preventDefault();
    svg.addEventListener('wheel', preventScroll, { passive: false });
    return () => { observer.disconnect(); svg.removeEventListener('wheel', preventScroll); };
  }, []);
  const drag = useRef<{ x: number; y: number; camera: Camera; moved: boolean } | null>(null);
  const byId = useMemo(() => new Map(graph.nodes.map(node => [node.id, node])), [graph]);
  const fit = useMemo(() => {
    const xs = graph.nodes.map(node => node.x);
    const ys = graph.nodes.map(node => node.y);
    const minX = Math.min(0, ...xs), maxX = Math.max(0, ...xs);
    const minY = Math.min(0, ...ys), maxY = Math.max(0, ...ys);
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, zoom: Math.min(Math.max(100, size.width - 80) / Math.max(1, maxX - minX), Math.max(100, size.height - 100) / Math.max(1, maxY - minY), 2) };
  }, [graph, size]);
  const [cameraOverride, setCamera] = useState<{ selectedId: string; camera: Camera } | null>(null);
  const selected = byId.get(selectedId);
  const camera = cameraOverride?.selectedId === selectedId ? cameraOverride.camera : {
    x: selected?.x ?? fit.x,
    y: selected?.y ?? fit.y,
    zoom: Math.max(fit.zoom, 0.9),
  };
  const changeCamera = (next: Camera) => setCamera({ selectedId, camera: next });
  const zoomBy = (factor: number) => changeCamera({ ...camera, zoom: Math.max(0.15, Math.min(5, camera.zoom * factor)) });
  const point = (event: PointerEvent<SVGSVGElement>) => {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
  };
  const nodeSize = (node: KnowledgeNode) => (node.id === currentId ? 8 : node.type === 'post' ? 5 : 7) / camera.zoom;
  // 在屏幕坐标中限制标签密度，当前节点与本页标签始终优先。
  const labels = new Set<string>();
  const occupied: { x: number; y: number; width: number }[] = [];
  const candidates = [...graph.nodes].sort((a, b) => {
    const priority = (node: KnowledgeNode) => node.id === selectedId ? 0 : node.id === currentId ? 1 : highlighted.has(node.id) ? 2 : 3;
    return priority(a) - priority(b);
  });
  for (const node of candidates) {
    const important = node.id === selectedId || node.id === currentId;
    if (!important && !highlighted.has(node.id) && (node.type === 'post' || camera.zoom < 0.7)) continue;
    const x = (node.x - camera.x) * camera.zoom + size.width / 2 + 12;
    const y = (node.y - camera.y) * camera.zoom + size.height / 2;
    const width = Math.min(node.label.length, 23) * 9 + (node.id === currentId ? 90 : 0);
    if (x < 0 || x > size.width - 20 || y < 15 || y > size.height - 30) continue;
    if (!important && occupied.some(box => Math.abs(box.y - y) < 20 && x < box.x + box.width && x + width > box.x)) continue;
    labels.add(node.id);
    occupied.push({ x, y, width });
    if (labels.size >= 60) break;
  }

  return (
    <div className="kg-plot">
      <div className="kg-zoom" aria-label="Graph controls">
        <button type="button" title="Zoom in" aria-label="Zoom in" onClick={() => zoomBy(1.3)}><FiPlus /></button>
        <button type="button" title="Zoom out" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.3)}><FiMinus /></button>
        <button type="button" title="Fit all nodes" aria-label="Fit all nodes" onClick={() => changeCamera(fit)}><FiMaximize /></button>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${size.width} ${size.height}`}
        role="group"
        aria-label="Knowledge graph. Select a node to explore its connections. Use the list view for all articles."
        onWheel={event => zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12)}
        onPointerDown={event => {
          if (event.button !== 0) return;
          const p = point(event);
          drag.current = { x: p.x, y: p.y, camera, moved: false };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (!drag.current) return;
          const p = point(event);
          const dx = p.x - drag.current.x, dy = p.y - drag.current.y;
          if (Math.hypot(dx, dy) > 4) drag.current.moved = true;
          changeCamera({ ...camera, x: drag.current.camera.x - dx / camera.zoom, y: drag.current.camera.y - dy / camera.zoom });
        }}
        onPointerUp={event => {
          const moved = drag.current?.moved;
          drag.current = null;
          // 指针捕获会将点击重定向到 SVG，使用释放位置解析节点。
          if (!moved) {
            const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-node-id]');
            if (element) onSelect(element.getAttribute('data-node-id')!);
          }
        }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <g transform={`translate(${size.width / 2} ${size.height / 2}) scale(${camera.zoom}) translate(${-camera.x} ${-camera.y})`}>
          {graph.edges.map(edge => {
            const source = byId.get(edge.source), target = byId.get(edge.target);
            if (!source || !target) return null;
            const active = edge.source === selectedId || edge.target === selectedId;
            return <line key={`${edge.type}:${edge.source}:${edge.target}`} x1={source.x} y1={source.y} x2={target.x} y2={target.y} className={active ? 'kg-edge kg-edge-active' : 'kg-edge'} strokeWidth={(active ? 2 : 1) / camera.zoom} strokeDasharray={edge.type === 'link' ? `${5 / camera.zoom} ${4 / camera.zoom}` : undefined} />;
          })}
          {graph.nodes.map(node => {
            const active = highlighted.has(node.id) || node.id === selectedId;
            const r = nodeSize(node);
            const showLabel = labels.has(node.id);
            const availableWidth = size.width / 2 - (node.x - camera.x) * camera.zoom - 24;
            const maxCharacters = Math.max(3, Math.min(23, Math.floor(availableWidth / 12)));
            const label = node.label.length > maxCharacters ? `${node.label.slice(0, maxCharacters - 1)}…` : node.label;
            return (
              <g key={node.id} data-node-id={node.id} transform={`translate(${node.x} ${node.y})`} role="button" tabIndex={0} aria-label={`${nodeTypeLabels[node.type]}: ${node.label}${node.id === currentId ? ' (Current page)' : ''}`} aria-pressed={node.id === selectedId} className={`kg-node kg-node-${node.type}`} opacity={active || node.id === currentId ? 1 : 0.32}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(node.id); } }}>
                <title>{nodeTypeLabels[node.type]}: {node.label}{node.id === currentId ? ' · Current page' : ''}</title>
                <circle r={14 / camera.zoom} fill="transparent" className="kg-hit" />
                {node.type === 'post' ? <circle r={r} className="kg-mark" strokeWidth={2 / camera.zoom} /> : <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={node.type === 'tag' ? r : 1} transform={node.type === 'topic' ? 'rotate(45)' : undefined} className="kg-mark" strokeWidth={2 / camera.zoom} />}
                {(node.id === currentId || node.id === selectedId) && <circle r={r + 4 / camera.zoom} className="kg-selection" strokeWidth={2 / camera.zoom} strokeDasharray={node.id === currentId ? undefined : `${3 / camera.zoom} ${3 / camera.zoom}`} />}
                {showLabel && <text x={12 / camera.zoom} y={4 / camera.zoom} fontSize={12 / camera.zoom} className="kg-label">{label}</text>}
              </g>
            );
          })}
        </g>
      </svg>
      <p className="kg-plot-hint">Drag to pan · Scroll or use + / − to zoom · Dashed links are citations</p>
    </div>
  );
}
