import { useEffect, useRef, useState } from 'react';

// Drag to pan, wheel or pinch to zoom, +/−/fit buttons. Wraps any drawing (SVG plan, elevation).
export default function PanZoom({ children, resetKey }) {
  const box = useRef(null);
  const [t, setT] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef(null);
  const pts = useRef(new Map());

  useEffect(() => setT({ x: 0, y: 0, k: 1 }), [resetKey]);

  const zoomAt = (cx, cy, f) => setT((s) => {
    const k = Math.max(0.4, Math.min(8, s.k * f));
    const r = k / s.k;
    return { k, x: cx - (cx - s.x) * r, y: cy - (cy - s.y) * r };
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const b = el.getBoundingClientRect();
      zoomAt(e.clientX - b.left, e.clientY - b.top, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const down = (e) => {
    box.current.setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = { x: e.clientX, y: e.clientY, dist: null };
  };
  const move = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = box.current.getBoundingClientRect();
      if (drag.current.dist) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / drag.current.dist);
      drag.current.dist = d;
      return;
    }
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
    drag.current.x = e.clientX; drag.current.y = e.clientY;
    setT((s) => ({ ...s, x: s.x + dx, y: s.y + dy }));
  };
  const up = (e) => { pts.current.delete(e.pointerId); if (pts.current.size < 2 && drag.current) drag.current.dist = null; };
  const btn = (f) => { const b = box.current.getBoundingClientRect(); zoomAt(b.width / 2, b.height / 2, f); };

  return (
    <div ref={box} className="absolute inset-0 cursor-grab touch-none overflow-hidden active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={(e) => { const b = box.current.getBoundingClientRect(); zoomAt(e.clientX - b.left, e.clientY - b.top, 1.8); }}>
      <div className="absolute inset-0 p-2" style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.k})`, transformOrigin: '0 0' }}>{children}</div>
      <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-lg border border-line bg-white/95 text-sm font-bold shadow-sm" onPointerDown={(e) => e.stopPropagation()}>
        <button className="px-2.5 py-1.5 hover:bg-paper" title="Zoom in" onClick={() => btn(1.3)}>+</button>
        <button className="border-y border-line px-2.5 py-1.5 hover:bg-paper" title="Zoom out" onClick={() => btn(1 / 1.3)}>−</button>
        <button className="px-2 py-1.5 text-[10px] hover:bg-paper" title="Fit" onClick={() => setT({ x: 0, y: 0, k: 1 })}>FIT</button>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-white/90 px-2 py-0.5 text-[10px] text-muted">{Math.round(t.k * 100)}% · drag to pan · scroll to zoom</div>
    </div>
  );
}
