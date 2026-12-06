import { forwardRef, useMemo } from 'react';
import { evaluate, fmt, floorName, OPENISH, floorOf } from '../../../shared/engine.js';

const S = 12; // px per foot
const ML = 78, MT = 86, MR = 120, MB = 150;
const INK = '#111';
const FUR = { fill: '#f6f7f9', stroke: '#2b2f36', strokeWidth: 1 };
const fmtU = (v) => fmt(v).replace("'-", "'-").toUpperCase();

// Furniture symbols in a local frame: x along the wall (0..L), y away from the wall (0..D), back at y = 0.
function Symbol({ k, L, D }) {
  const r = (x, y, w, h, extra = {}) => <rect x={x} y={y} width={Math.max(0.5, w)} height={Math.max(0.5, h)} {...FUR} {...extra} />;
  const ft = S;
  switch (k) {
    case 'queen_bed':
    case 'single_bed': {
      const pillows = k === 'queen_bed' ? 2 : 1;
      const pw = (L - ft * 0.9) / pillows;
      return <g>
        {r(0, 0, L, D, { rx: 2 })}
        {r(0, 0, L, ft * 0.45, { fill: '#e6e8ec' })}
        {Array.from({ length: pillows }, (_, i) => r(ft * 0.3 + i * (pw + ft * 0.3), ft * 0.7, pw - ft * 0.3, ft * 1.2, { rx: 2 }))}
        <line x1={0} x2={L} y1={D * 0.42} y2={D * 0.42} {...FUR} />
        <line x1={L} x2={L - ft * 1.4} y1={D * 0.42} y2={D * 0.42 + ft * 1.2} {...FUR} />
      </g>;
    }
    case 'side_table': return <g>{r(0, 0, L, D)}<circle cx={L / 2} cy={D / 2} r={Math.min(L, D) * 0.28} {...FUR} /></g>;
    case 'wardrobe': return <g>{r(0, 0, L, D, { fill: '#f2f4f7' })}<line x1={0} x2={L} y1={D / 2} y2={D / 2} {...FUR} strokeWidth="0.6" />
      {Array.from({ length: Math.floor(L / (ft * 0.8)) }, (_, i) => <line key={i} x1={(i + 0.5) * ft * 0.8} x2={(i + 0.9) * ft * 0.8} y1={D * 0.2} y2={D * 0.8} {...FUR} strokeWidth="0.5" />)}
      <text x={L / 2} y={D / 2 + 3} fontSize="7" textAnchor="middle" fill="#555">W/R</text></g>;
    case 'dressing': return <g>{r(0, 0, L, D)}<circle cx={L / 2} cy={D + ft * 0.9} r={ft * 0.55} {...FUR} /></g>;
    case 'sofa_3': case 'sofa_2': case 'armchair': {
      const n = k === 'sofa_3' ? 3 : k === 'sofa_2' ? 2 : 1;
      const arm = ft * 0.55, back = ft * 0.7;
      return <g>
        {r(0, 0, L, D, { fill: '#e7e9ee', rx: 2 })}
        {r(arm, back, L - 2 * arm, D - back, { rx: 1 })}
        {Array.from({ length: n - 1 }, (_, i) => <line key={i} x1={arm + ((i + 1) * (L - 2 * arm)) / n} x2={arm + ((i + 1) * (L - 2 * arm)) / n} y1={back} y2={D} {...FUR} />)}
      </g>;
    }
    case 'coffee_table': return <g>{r(0, 0, L, D, { rx: 2 })}{r(ft * 0.25, ft * 0.25, L - ft * 0.5, D - ft * 0.5, { fill: 'none' })}</g>;
    case 'tv_console': return <g>{r(0, 0, L, D)}<line x1={L * 0.12} x2={L * 0.88} y1={D * 0.55} y2={D * 0.55} stroke={INK} strokeWidth="2.5" /></g>;
    case 'dining_6': case 'dining_4': {
      const n = k === 'dining_6' ? 3 : 2, inset = ft * 0.9;
      const tw = L - 2 * inset, th = D - 2 * inset, cw = ft * 1.4;
      const chairs = [];
      for (let i = 0; i < n; i++) {
        const cx = inset + ((i + 0.5) * tw) / n - cw / 2;
        chairs.push(r(cx, inset - ft * 0.75, cw, ft * 0.7, { key: `t${i}`, rx: 1 }), r(cx, inset + th + ft * 0.05, cw, ft * 0.7, { key: `b${i}`, rx: 1 }));
      }
      return <g>{chairs}{r(inset, inset, tw, th, { rx: 2 })}</g>;
    }
    case 'counter': {
      const hob = Math.min(L * 0.3, ft * 3), sink = Math.min(L * 0.72, L - ft * 2.6);
      return <g>
        {r(0, 0, L, D, { fill: '#eef0f3' })}
        {L > ft * 5 && <g>{r(hob - ft * 1.1, D * 0.15, ft * 2.2, D * 0.7, { fill: '#fff' })}{[[-0.5, 0.33], [0.5, 0.33], [-0.5, 0.67], [0.5, 0.67]].map(([a, b], i) => <circle key={i} cx={hob + a * ft * 0.9} cy={D * b} r={ft * 0.28} {...FUR} fill="#fff" />)}</g>}
        {L > ft * 7 && <g>{r(sink, D * 0.18, ft * 1.0, D * 0.64, { fill: '#fff', rx: 2 })}{r(sink + ft * 1.1, D * 0.18, ft * 1.0, D * 0.64, { fill: '#fff', rx: 2 })}</g>}
      </g>;
    }
    case 'fridge': return <g>{r(0, 0, L, D)}<line x1={0} y1={D} x2={L} y2={0} {...FUR} strokeWidth="0.6" /><text x={L / 2} y={D / 2 + 3} fontSize="7" textAnchor="middle" fill="#555">REF</text></g>;
    case 'wc': return <g>{r(L * 0.1, 0, L * 0.8, D * 0.3, { rx: 1 })}<ellipse cx={L / 2} cy={D * 0.62} rx={L * 0.38} ry={D * 0.33} {...FUR} /></g>;
    case 'basin': return <g>{r(0, 0, L, D, { rx: 2 })}<ellipse cx={L / 2} cy={D * 0.55} rx={L * 0.3} ry={D * 0.27} {...FUR} /></g>;
    case 'shower': return <g>{r(0, 0, L, D, { fill: 'none', strokeDasharray: '4 3' })}<line x1={0} y1={0} x2={L} y2={D} {...FUR} strokeWidth="0.5" /><line x1={L} y1={0} x2={0} y2={D} {...FUR} strokeWidth="0.5" /><circle cx={L / 2} cy={D / 2} r={ft * 0.25} {...FUR} fill="#fff" /></g>;
    case 'car': {
      return <g>
        <rect x={0} y={0} width={L} height={D} rx={Math.min(L, D) * 0.18} {...FUR} />
        <path d={`M${L * 0.08} ${D * 0.3} L${L * 0.92} ${D * 0.3} M${L * 0.06} ${D * 0.72} L${L * 0.94} ${D * 0.72}`} {...FUR} />
        <rect x={L * 0.12} y={D * 0.3} width={L * 0.76} height={D * 0.42} {...FUR} fill="#fff" />
        <path d={`M${L * 0.08} ${D * 0.3} L${L * 0.04} ${D * 0.22} M${L * 0.92} ${D * 0.3} L${L * 0.96} ${D * 0.22}`} {...FUR} />
      </g>;
    }
    case 'desk': return <g>{r(0, 0, L, D)}{r(L / 2 - ft * 0.8, D + ft * 0.3, ft * 1.6, ft * 1.5, { rx: 3 })}</g>;
    case 'bookshelf': return <g>{r(0, 0, L, D)}{Array.from({ length: 4 }, (_, i) => <line key={i} x1={((i + 1) * L) / 5} x2={((i + 1) * L) / 5} y1={0} y2={D} {...FUR} strokeWidth="0.5" />)}</g>;
    case 'washing_machine': return <g>{r(0, 0, L, D)}<circle cx={L / 2} cy={D / 2} r={Math.min(L, D) * 0.32} {...FUR} /></g>;
    case 'prayer_mat': return <g>{r(0, 0, L, D, { fill: '#f3ece0' })}<path d={`M${L * 0.25} ${D * 0.4} Q${L / 2} ${D * 0.1} ${L * 0.75} ${D * 0.4}`} {...FUR} fill="none" /></g>;
    case 'hospital_bed': return <g>{r(0, 0, L, D, { rx: 2 })}{r(ft * 0.3, ft * 0.4, L - ft * 0.6, ft * 1.1, { rx: 2 })}<line x1={0} x2={L} y1={D * 0.45} y2={D * 0.45} {...FUR} />{[0, L].map((x, i) => <line key={i} x1={x} x2={x} y1={D * 0.25} y2={D * 0.75} stroke={INK} strokeWidth="2" />)}<text x={L / 2} y={D * 0.75} fontSize="6" textAnchor="middle" fill="#555">BED</text></g>;
    case 'bedside_locker': case 'equipment': return <g>{r(0, 0, L, D)}<line x1={0} y1={0} x2={L} y2={D} {...FUR} strokeWidth="0.5" /></g>;
    case 'ot_table': return <g>{r(0, 0, L, D, { rx: 3 })}<circle cx={L / 2} cy={D / 2} r={Math.max(L, D) * 0.45} {...FUR} fill="none" strokeDasharray="3 3" /><text x={L / 2} y={D / 2 + 3} fontSize="6" textAnchor="middle" fill="#555">OT</text></g>;
    case 'student_desk': case 'teacher_desk': case 'office_desk': {
      const seats = k === 'student_desk' ? Math.max(1, Math.floor(L / (ft * 2))) : 1;
      return <g>{r(0, 0, L, D * 0.55)}{Array.from({ length: seats }, (_, i) => r((L / seats) * (i + 0.5) - ft * 0.6, D * 0.62, ft * 1.2, D * 0.35, { key: i, rx: 3 }))}</g>;
    }
    case 'whiteboard': return <g><rect x={0} y={0} width={L} height={Math.max(2, D)} fill={INK} /><text x={L / 2} y={D + 8} fontSize="6" textAnchor="middle" fill="#555">WHITEBOARD</text></g>;
    case 'lab_bench': return <g>{r(0, 0, L, D, { fill: '#eef0f3' })}{Array.from({ length: Math.floor(L / (ft * 2.5)) }, (_, i) => <circle key={i} cx={ft * 1.25 + i * ft * 2.5} cy={D + ft * 0.9} r={ft * 0.5} {...FUR} />)}{r(L * 0.45, D * 0.2, ft, D * 0.6, { fill: '#fff', rx: 2 })}</g>;
    case 'reception_desk': case 'nurse_counter': return <g><path d={`M0 ${D} V${D * 0.35} H${L} V${D}`} {...FUR} fill="#eef0f3" />{r(ft * 0.3, 0, L - ft * 0.6, D * 0.35)}<circle cx={L / 2} cy={D * 0.15} r={ft * 0.5} {...FUR} /></g>;
    case 'chair_row': return <g>{Array.from({ length: Math.floor(L / (ft * 1.8)) }, (_, i) => r(i * ft * 1.8 + ft * 0.1, 0, ft * 1.6, D, { key: i, rx: 2 }))}</g>;
    case 'exam_couch': return <g>{r(0, 0, L, D, { rx: 3 })}{r(ft * 0.2, ft * 0.2, L - ft * 0.4, ft * 1.2, { rx: 2 })}</g>;
    case 'shelf': return <g>{r(0, 0, L, D, { fill: '#f2f4f7' })}<line x1={0} x2={L} y1={D / 2} y2={D / 2} {...FUR} strokeWidth="0.5" /></g>;
    case 'treadmill': return <g>{r(0, 0, L, D, { rx: 2 })}{r(L * 0.15, D * 0.18, L * 0.7, D * 0.75, { fill: '#e7e9ee' })}{r(0, 0, L, D * 0.12, { fill: INK })}</g>;
    case 'weight_rack': return <g>{r(0, 0, L, D)}{Array.from({ length: Math.floor(L / (ft * 0.8)) }, (_, i) => <circle key={i} cx={ft * 0.5 + i * ft * 0.8} cy={D / 2} r={ft * 0.28} {...FUR} />)}</g>;
    case 'bench_press': return <g>{r(L / 2 - ft * 0.6, ft * 0.8, ft * 1.2, D - ft * 1.5, { rx: 2 })}<line x1={0} x2={L} y1={ft * 0.6} y2={ft * 0.6} stroke={INK} strokeWidth="2" /></g>;
    case 'locker': return <g>{r(0, 0, L, D, { fill: '#eef0f3' })}{Array.from({ length: Math.floor(L / (ft * 1.2)) }, (_, i) => <line key={i} x1={(i + 1) * ft * 1.2} x2={(i + 1) * ft * 1.2} y1={0} y2={D} {...FUR} strokeWidth="0.5" />)}<text x={L / 2} y={D / 2 + 3} fontSize="6" textAnchor="middle" fill="#555">LOCKERS</text></g>;
    case 'wc_cubicle': return <g><path d={`M0 0 V${D} M${L} 0 V${D}`} stroke={INK} strokeWidth="1.5" /><path d={`M${L * 0.15} ${D} A${L * 0.7} ${L * 0.7} 0 0 1 ${L * 0.85} ${D - L * 0.7}`} {...FUR} fill="none" strokeWidth="0.5" />{r(L * 0.25, 0, L * 0.5, ft * 0.6, { rx: 1 })}<ellipse cx={L / 2} cy={ft * 1.4} rx={L * 0.22} ry={ft * 0.75} {...FUR} /></g>;
    case 'basin_counter': return <g>{r(0, 0, L, D)}{Array.from({ length: Math.max(1, Math.floor(L / (ft * 2.5))) }, (_, i) => <ellipse key={i} cx={ft * 1.25 + i * ft * 2.5} cy={D / 2} rx={ft * 0.7} ry={D * 0.3} {...FUR} />)}</g>;
    case 'cafe_table': return <g><circle cx={L / 2} cy={D / 2} r={Math.min(L, D) * 0.28} {...FUR} />{[[0.5, 0.06], [0.5, 0.94]].map(([a, b], i) => <circle key={i} cx={L * a} cy={D * b} r={ft * 0.5} {...FUR} />)}</g>;
    case 'reading_table': return <g>{r(L * 0.15, D * 0.25, L * 0.7, D * 0.5, { rx: 2 })}{Array.from({ length: 3 }, (_, i) => [r(L * 0.2 + i * L * 0.22, 0, ft * 1.2, D * 0.2, { key: `a${i}`, rx: 2 }), r(L * 0.2 + i * L * 0.22, D * 0.8, ft * 1.2, D * 0.2, { key: `b${i}`, rx: 2 })])}</g>;
    case 'plant': return <g><circle cx={L / 2} cy={D / 2} r={Math.min(L, D) * 0.45} {...FUR} fill="#e4efdc" /><path d={`M${L / 2} ${D * 0.1} V${D * 0.9} M${L * 0.1} ${D / 2} H${L * 0.9}`} {...FUR} strokeWidth="0.5" /></g>;
    default: return r(0, 0, L, D);
  }
}

function Stair({ r, X, Y, up }) {
  // Dog-leg: two flights along the long side with a mid wall and landing.
  const wide = r.w > r.h;
  const els = [];
  const n = 9;
  const land = Math.min(3.5, (wide ? r.w : r.h) * 0.25);
  if (!wide) {
    const midX = r.x + r.w / 2;
    const y0 = r.y + 0.3, y1 = r.y + r.h - land;
    for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; els.push(<line key={i} x1={X(r.x + 0.3)} x2={X(r.x + r.w - 0.3)} y1={Y(y)} y2={Y(y)} stroke="#222" strokeWidth="0.9" />); }
    els.push(<line key="m" x1={X(midX)} x2={X(midX)} y1={Y(y0)} y2={Y(y1)} stroke="#222" strokeWidth="2" />);
    els.push(<path key="a1" d={`M${X(r.x + r.w * 0.25)} ${Y(y0 + 0.5)} L${X(r.x + r.w * 0.25)} ${Y(y1 - 0.3)}`} stroke="#222" strokeWidth="1.2" markerEnd="url(#arr)" />);
    els.push(<path key="a2" d={`M${X(r.x + r.w * 0.75)} ${Y(y1 - 0.3)} L${X(r.x + r.w * 0.75)} ${Y(y0 + 0.5)}`} stroke="#222" strokeWidth="1.2" markerEnd="url(#arr)" />);
    els.push(<text key="t" x={X(r.x + r.w * 0.25)} y={Y(y0) + 12} fontSize="8" fontWeight="700" textAnchor="middle">{up ? 'UP' : 'DN'}</text>);
  } else {
    const midY = r.y + r.h / 2;
    const x0 = r.x + 0.3, x1 = r.x + r.w - land;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; els.push(<line key={i} y1={Y(r.y + 0.3)} y2={Y(r.y + r.h - 0.3)} x1={X(x)} x2={X(x)} stroke="#222" strokeWidth="0.9" />); }
    els.push(<line key="m" y1={Y(midY)} y2={Y(midY)} x1={X(x0)} x2={X(x1)} stroke="#222" strokeWidth="2" />);
    els.push(<path key="a1" d={`M${X(x0 + 0.5)} ${Y(r.y + r.h * 0.25)} L${X(x1 - 0.3)} ${Y(r.y + r.h * 0.25)}`} stroke="#222" strokeWidth="1.2" markerEnd="url(#arr)" />);
    els.push(<path key="a2" d={`M${X(x1 - 0.3)} ${Y(r.y + r.h * 0.75)} L${X(x0 + 0.5)} ${Y(r.y + r.h * 0.75)}`} stroke="#222" strokeWidth="1.2" markerEnd="url(#arr)" />);
    els.push(<text key="t" x={X(x0) + 10} y={Y(r.y + r.h * 0.25) - 4} fontSize="8" fontWeight="700">{up ? 'UP' : 'DN'}</text>);
  }
  return <g>{els}</g>;
}

const PlanView = forwardRef(function PlanView({ script, req, floor = 0, furnished = true, focus }, ref) {
  const ev = useMemo(() => evaluate(script, req), [script, req]);
  const L = ev.layout;
  const f = floorOf(L, floor) || L.floors[0];
  if (!f) return null;
  const site = req?.site || { width: L.W, depth: L.D, front: 0, rear: 0, side: 0 };
  const SW = site.width, SD = site.depth, ox = site.side || 0, oy = site.front || 0;
  const X = (x) => ML + (ox + x) * S;
  const Y = (y) => MT + (SD - (oy + y)) * S;
  const vbW = ML + SW * S + MR, vbH = MT + SD * S + MB;
  const bad = new Set(ev.issues.filter((i) => i.floor === f.index && i.room).map((i) => i.room));
  const near = (a, b) => Math.abs(a - b) < 0.05;
  const topFloor = floor !== -1 && floor === L.floors.length - 1;

  // Walls as filled black bars centred on room edges.
  const walls = [];
  const seen = new Set();
  f.rooms.forEach((r) => {
    if (OPENISH.has(r.type)) return;
    [[r.x, r.y, r.x + r.w, r.y], [r.x, r.y + r.h, r.x + r.w, r.y + r.h], [r.x, r.y, r.x, r.y + r.h], [r.x + r.w, r.y, r.x + r.w, r.y + r.h]].forEach(([x1, y1, x2, y2], i) => {
      const key = [x1, y1, x2, y2].map((v) => v.toFixed(2)).join();
      if (seen.has(key)) return;
      seen.add(key);
      const outer = (i === 0 && near(y1, 0)) || (i === 1 && near(y1, f.depth)) || (i === 2 && near(x1, 0)) || (i === 3 && near(x1, L.W));
      if (r.type === 'porch' && i === 0 && outer) return; // open to the gate
      const t = (outer ? 0.75 : 0.375) * S;
      walls.push(i < 2
        ? <rect key={key} x={X(x1) - t / 2} y={Y(y1) - t / 2} width={(x2 - x1) * S + t} height={t} fill={INK} />
        : <rect key={key} x={X(x1) - t / 2} y={Y(y2) - t / 2} width={t} height={(y2 - y1) * S + t} fill={INK} />);
    });
  });

  const opening = (o, t) => o.vertical
    ? <rect x={X(o.x1) - t / 2 - 1} y={Y(o.y2)} width={t + 2} height={(o.y2 - o.y1) * S} fill="#fff" />
    : <rect x={X(o.x1)} y={Y(o.y1) - t / 2 - 1} width={(o.x2 - o.x1) * S} height={t + 2} fill="#fff" />;

  const doorEls = ev.doors.filter((d) => d.floor === f.index).map((d, i) => {
    const room = f.rooms.find((r) => r.name === d.room);
    const len = d.vertical ? d.y2 - d.y1 : d.x2 - d.x1;
    const t = 0.75 * S;
    if (d.into === 'STREET' && room?.type === 'porch') return <g key={i}>{opening(d, t)}</g>;
    const hx = d.x1, hy = d.y1;
    let lx, ly;
    if (d.vertical) { const dir = room && room.x + room.w / 2 > d.x1 ? 1 : -1; lx = hx + dir * len; ly = hy; }
    else { const dir = room && room.y + room.h / 2 > d.y1 ? 1 : -1; lx = hx; ly = hy + dir * len; }
    const a = [X(lx) - X(hx), Y(ly) - Y(hy)], b = [X(d.x2) - X(hx), Y(d.y2) - Y(hy)];
    const sweep = a[0] * b[1] - a[1] * b[0] > 0 ? 1 : 0;
    return <g key={i}>
      {opening(d, t)}
      <line x1={X(hx)} y1={Y(hy)} x2={X(lx)} y2={Y(ly)} stroke={INK} strokeWidth="2.2" />
      <path d={`M${X(lx)} ${Y(ly)} A${len * S} ${len * S} 0 0 ${sweep} ${X(d.x2)} ${Y(d.y2)}`} fill="none" stroke="#3a3f47" strokeWidth="0.9" />
    </g>;
  });

  const winEls = ev.windows.filter((w) => w.floor === f.index).map((w, i) => {
    const t = 0.75 * S;
    if (w.vertical) {
      const x = X(w.x1), y1 = Y(w.y2), h = (w.y2 - w.y1) * S;
      return <g key={i}>{opening(w, t)}<rect x={x - t / 2} y={y1} width={t} height={h} fill="#fff" stroke={INK} strokeWidth="1" />{[-0.17, 0.17].map((k) => <line key={k} x1={x + k * t} x2={x + k * t} y1={y1} y2={y1 + h} stroke={INK} strokeWidth="0.8" />)}</g>;
    }
    const y = Y(w.y1), x1 = X(w.x1), wd = (w.x2 - w.x1) * S;
    return <g key={i}>{opening(w, t)}<rect x={x1} y={y - t / 2} width={wd} height={t} fill="#fff" stroke={INK} strokeWidth="1" />{[-0.17, 0.17].map((k) => <line key={k} x1={x1} x2={x1 + wd} y1={y + k * t} y2={y + k * t} stroke={INK} strokeWidth="0.8" />)}</g>;
  });

  const furn = furnished ? ev.furniture.filter((it) => it.floor === f.index).map((it, i) => {
    const sx = X(it.x), sy = Y(it.y + it.h), sw = it.w * S, sh = it.h * S;
    const rot = { N: 0, S: 180, W: -90, E: 90 }[it.wall] ?? 0;
    const along = rot === 0 || rot === 180 ? sw : sh, depth = rot === 0 || rot === 180 ? sh : sw;
    return <g key={i} transform={`translate(${sx + sw / 2} ${sy + sh / 2}) rotate(${rot}) translate(${-along / 2} ${-depth / 2})`}><Symbol k={it.key} L={along} D={depth} /></g>;
  }) : null;

  // Grid lines from room edges.
  const xs = [...new Set(f.rooms.flatMap((r) => [r.x, r.x + r.w]).map((v) => +v.toFixed(1)))].sort((a, b) => a - b);
  const ys = [...new Set(f.rooms.flatMap((r) => [r.y, r.y + r.h]).map((v) => +v.toFixed(1)))].sort((a, b) => a - b);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const tick = (x, y) => <line x1={x - 6} y1={y + 6} x2={x + 6} y2={y - 6} stroke={INK} strokeWidth="1.3" />;
  const bottomY = MT + SD * S + 34, rightX = ML + SW * S + 34;

  return (
    <svg ref={ref} viewBox={`0 0 ${vbW} ${vbH}`} className="h-full w-full" xmlns="http://www.w3.org/2000/svg" style={{ fontFamily: 'Schibsted Grotesk, Arial, sans-serif' }}>
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#222" /></marker></defs>
      <rect width={vbW} height={vbH} fill="#fff" />
      {/* site and setbacks */}
      <rect x={ML} y={MT} width={SW * S} height={SD * S} fill="none" stroke="#8a8f98" strokeDasharray="10 4 2 4" />
      {floor === -1 && <text x={X(L.W / 2)} y={MT - 62} textAnchor="middle" fontSize="12" fontWeight="800" fill="#6b665d">BASEMENT · FFL −10'-0" BELOW GROUND · MECHANICAL VENTILATION</text>}
      {floor === 0 && site.front > 0 && <g>
        <rect x={ML} y={Y(0)} width={SW * S} height={site.front * S} fill="#eef5ea" />
        <text x={ML + (SW * S) / 2} y={Y(0) + (site.front * S) / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#4b6a43">FRONT OPEN SPACE {fmtU(site.front)} (SETBACK)</text>
      </g>}
      {floor === 0 && site.rear > 0 && <g>
        <rect x={ML} y={MT} width={SW * S} height={site.rear * S} fill="#eef5ea" />
        <text x={ML + (SW * S) / 2} y={MT + (site.rear * S) / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#4b6a43">REAR OPEN SPACE {fmtU(site.rear)}</text>
      </g>}
      {/* grid */}
      <g stroke="#7d8591" strokeWidth="0.8" strokeDasharray="10 3 2 3">
        {xs.map((x) => <line key={`gx${x}`} x1={X(x)} x2={X(x)} y1={MT - 22} y2={Y(f.depth)} />)}
        {ys.map((y) => <line key={`gy${y}`} y1={Y(y)} y2={Y(y)} x1={ML - 22} x2={X(0)} />)}
      </g>
      {xs.map((x, i) => <g key={`bx${x}`}><circle cx={X(x)} cy={MT - 40} r="15" fill="#f7f8fa" stroke={INK} strokeWidth="1.2" /><text x={X(x)} y={MT - 36} textAnchor="middle" fontSize="11" fontWeight="700">{letters[i] || i}</text></g>)}
      {ys.map((y, i) => <g key={`by${y}`}><circle cx={ML - 40} cy={Y(y)} r="15" fill="#f7f8fa" stroke={INK} strokeWidth="1.2" /><text x={ML - 40} y={Y(y) + 4} textAnchor="middle" fontSize="11" fontWeight="700">{i + 1}</text></g>)}

      {/* rooms */}
      {f.rooms.map((r) => OPENISH.has(r.type) ? (
        <g key={r.id}>
          <rect x={X(r.x)} y={Y(r.y + r.h)} width={r.w * S} height={r.h * S} fill={r.type === 'open' ? '#eef5ea' : r.type === 'pool' ? '#e9e4da' : '#fff'} stroke="#5b6470" strokeDasharray={r.type === 'pool' ? undefined : '5 3'} />
          {r.type === 'pool' && <g><rect x={X(r.x) + 1.2 * S} y={Y(r.y + r.h) + 1.2 * S} width={Math.max(4, (r.w - 2.4) * S)} height={Math.max(4, (r.h - 2.4) * S)} rx={4} fill="#8fcbe6" stroke="#2f6f8f" strokeWidth="2" />{Array.from({ length: 4 }, (_, k) => <path key={k} d={`M${X(r.x) + 2 * S} ${Y(r.y + r.h) + (2 + k * (r.h - 4) / 3) * S} q${S} ${-0.4 * S} ${2 * S} 0 t${2 * S} 0 t${2 * S} 0`} fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.8" />)}{[0, 1, 2].map((k) => <line key={k} x1={X(r.x) + 1.2 * S} x2={X(r.x) + 3.2 * S} y1={Y(r.y) - (1.4 + k * 0.6) * S} y2={Y(r.y) - (1.4 + k * 0.6) * S} stroke="#2f6f8f" strokeWidth="1" />)}</g>}
          {r.type === 'ots' && <path d={`M${X(r.x)} ${Y(r.y)} L${X(r.x + r.w)} ${Y(r.y + r.h)} M${X(r.x)} ${Y(r.y + r.h)} L${X(r.x + r.w)} ${Y(r.y)}`} stroke="#5b6470" strokeDasharray="5 3" strokeWidth="0.8" />}
        </g>
      ) : <rect key={r.id} x={X(r.x)} y={Y(r.y + r.h)} width={r.w * S} height={r.h * S} fill={focus === r.name ? '#fff3dc' : r.type === 'porch' || r.type === 'wash' || r.type === 'terrace' ? '#fafafa' : '#fff'} />)}
      {f.rooms.filter((r) => r.type === 'stair').map((r) => <Stair key={r.id} r={r} X={X} Y={Y} up={!topFloor} />)}
      {furn}
      {walls}
      {winEls}
      {doorEls}
      {f.rooms.filter((r) => r.type === 'porch').map((r) => near(r.y, 0) && <text key={r.id} x={X(r.x + r.w / 2)} y={Y(0) - 8} textAnchor="middle" fontSize="9" fontWeight="700">S/G GATE</text>)}
      {f.rooms.filter((r) => bad.has(r.name)).map((r) => (
        <rect key={`bad${r.id}`} x={X(r.x) + 6} y={Y(r.y + r.h) + 6} width={r.w * S - 12} height={r.h * S - 12} fill="none" stroke="#c8371e" strokeWidth="2.5" strokeDasharray="7 4" />
      ))}
      {f.rooms.map((r) => {
        const small = r.w < 6 || r.h < 5;
        const fs = Math.max(8, Math.min(12.5, (r.w * S) / (r.name.length * 0.72)));
        const cy = Y(r.y + r.h / 2) + (r.type === 'stair' ? 0 : 0);
        return (
          <g key={`l${r.id}`} textAnchor="middle" pointerEvents="none">
            <text x={X(r.x + r.w / 2)} y={cy - (small ? 0 : 2)} fontSize={fs} fontWeight="800" fill={INK} paintOrder="stroke" stroke="#fff" strokeWidth="4">{r.name}</text>
            {!small && <text x={X(r.x + r.w / 2)} y={cy + 11} fontSize="9" fontWeight="600" fill="#222" paintOrder="stroke" stroke="#fff" strokeWidth="4">{fmtU(r.w)} X {fmtU(r.h)}</text>}
          </g>
        );
      })}

      {/* dimension chains */}
      <g stroke={INK} strokeWidth="1" fontSize="10.5" fontWeight="700">
        <line x1={X(0)} x2={X(L.W)} y1={bottomY} y2={bottomY} />
        {xs.map((x) => <g key={`dx${x}`}>{tick(X(x), bottomY)}<line x1={X(x)} x2={X(x)} y1={bottomY - 10} y2={bottomY + 8} strokeWidth="0.6" /></g>)}
        {xs.slice(1).map((x, i) => x - xs[i] > 1.5 && <text key={`tx${x}`} x={(X(x) + X(xs[i])) / 2} y={bottomY + 16} textAnchor="middle" stroke="none">{fmtU(x - xs[i])}</text>)}
        <line x1={ML} x2={ML + SW * S} y1={bottomY + 34} y2={bottomY + 34} />
        {tick(ML, bottomY + 34)}{tick(ML + SW * S, bottomY + 34)}
        <text x={ML + (SW * S) / 2} y={bottomY + 50} textAnchor="middle" stroke="none">OVERALL WIDTH: {fmtU(SW)}</text>
        <line x1={rightX} x2={rightX} y1={Y(0)} y2={Y(f.depth)} />
        {ys.map((y) => <g key={`dy${y}`}>{tick(rightX, Y(y))}</g>)}
        {ys.slice(1).map((y, i) => y - ys[i] > 1.5 && <text key={`ty${y}`} x={rightX + 14} y={(Y(y) + Y(ys[i])) / 2} textAnchor="middle" stroke="none" transform={`rotate(-90 ${rightX + 14} ${(Y(y) + Y(ys[i])) / 2})`}>{fmtU(y - ys[i])}</text>)}
        <line x1={rightX + 46} x2={rightX + 46} y1={MT} y2={MT + SD * S} />
        {tick(rightX + 46, MT)}{tick(rightX + 46, MT + SD * S)}
        <text x={rightX + 62} y={MT + (SD * S) / 2} textAnchor="middle" stroke="none" transform={`rotate(-90 ${rightX + 62} ${MT + (SD * S) / 2})`}>OVERALL DEPTH: {fmtU(SD)}</text>
      </g>
      {/* north arrow */}
      <g transform={`translate(${ML + SW * S + 70} ${MT - 44})`}>
        <circle r="18" fill="#fff" stroke={INK} strokeWidth="1.3" /><path d="M0 14 L0 -14" stroke={INK} strokeWidth="1.6" /><path d="M-5 -6 L0 -16 L5 -6z" fill={INK} />
        <text y="-24" textAnchor="middle" fontSize="11" fontWeight="800">N</text>
      </g>
      {/* scale bar + title */}
      <g transform={`translate(${ML} ${bottomY + 70})`}>
        {[0, 1, 2].map((i) => <rect key={i} x={i * 5 * S} y="0" width={5 * S} height="7" fill={i % 2 ? '#fff' : INK} stroke={INK} />)}
        {[0, 5, 10, 15].map((v) => <text key={v} x={v * S} y="20" fontSize="9" textAnchor="middle">{v}'</text>)}
      </g>
      <text x={vbW / 2} y={vbH - 14} textAnchor="middle" fontSize="12.5" fontWeight="800" letterSpacing="0.3">
        {floorName(f.index).toUpperCase()} — {furnished ? 'FURNISHED ARCHITECTURAL LAYOUT' : 'STRUCTURAL PLAN'}  |  PLOT {fmtU(SW)} × {fmtU(SD)}  |  SCALE 1/8" = 1'-0"
      </text>
    </svg>
  );
});

export default PlanView;
