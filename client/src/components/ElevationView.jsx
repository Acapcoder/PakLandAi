import { forwardRef, useMemo } from 'react';
import { evaluate, fmt, OPENISH } from '../../../shared/engine.js';

export const STYLES = {
  cad: { label: 'CAD line', wall: '#ffffff', band: '#e8edf3', frame: '#111', glass: '#ffffff', accent: '#cdd5df', door: '#ffffff' },
  modern: { label: 'Modern', wall: '#f3f2ef', band: '#3b3f45', frame: '#1d1f22', glass: '#9cc3dd', accent: '#6b7178', door: '#5b3a24' },
  spanish: { label: 'Spanish', wall: '#f3e5cc', band: '#e7d2ad', frame: '#5a3a22', glass: '#a9c8d8', accent: '#b5522e', door: '#6b3f22', arch: true },
  brick: { label: 'Brick & timber', wall: '#b85c3c', band: '#e9e4da', frame: '#f4f1ea', glass: '#9fc0d4', accent: '#7a4a2a', door: '#7a4a2a', brick: true },
  jaali: { label: 'Jaali & stone', wall: '#dccdaf', band: '#c4b18c', frame: '#4a3b2a', glass: '#9fbfcf', accent: '#8f7a55', door: '#5a4127', jaali: true },
  classic: { label: 'Classic (colonial)', wall: '#ece3cf', band: '#d8c9a6', frame: '#ffffff', glass: '#8fb2c9', accent: '#b9a77f', door: '#4b3020', classic: true },
  glass: { label: 'Glass curtain wall', wall: '#d9dde2', band: '#4a5260', frame: '#3a4250', glass: '#7fa6c4', accent: '#2f3744', door: '#2f3744', glassWall: true },
};

const S = 14;
const ML = 200, MR = 100, MT = 40, MB = 120;

const ElevationView = forwardRef(function ElevationView({ script, req, style = 'cad' }, ref) {
  const ev = useMemo(() => evaluate(script, req), [script, req]);
  const st = STYLES[style] || STYLES.cad;
  const L = ev.layout;
  const site = req?.site || { width: L.W, depth: L.D, front: 0, rear: 0, side: 0 };
  const H = req?.heights || { plinth: 2.5, storey: 11, parapet: 3.5, mumty: 9 };
  const F = L.floors.length;
  const ox = site.side || 0;
  const roof = H.plinth + H.storey * F;
  const top = F > 1 || L.floors[F - 1]?.rooms.some((r) => r.type === 'stair') ? roof + H.mumty + 1 : roof + H.parapet;
  const SW = site.width;
  const EX = (x) => ML + (ox + x) * S;
  const EY = (z) => MT + (top + 1 - z) * S;
  const vbW = ML + SW * S + MR, vbH = MT + (top + 1) * S + MB;
  const line = { stroke: '#111', strokeWidth: 1.4 };
  const ffl = (i) => H.plinth + H.storey * i;

  const Window = ({ x, w, z, h, key2 }) => {
    const mull = w > 4.5 ? 3 : 2;
    const arch = st.arch;
    const x1 = EX(x), y1 = EY(z + h), ww = w * S, hh = h * S;
    return <g key={key2}>
      {style !== 'cad' && <rect x={x1 - 6} y={y1 - 2} width={ww + 12} height={hh * 0.35} fill="#000" opacity="0.13" />}
      {st.classic ? <path d={`M${x1 - 8} ${y1 - 4} L${x1 + ww / 2} ${y1 - 18} L${x1 + ww + 8} ${y1 - 4} Z`} fill="#fff" stroke="#111" strokeWidth="1" /> : <rect x={x1 - 6} y={y1 - 9} width={ww + 12} height={7} fill={style === 'cad' ? '#111' : st.accent} />}
      {arch
        ? <path d={`M${x1} ${y1 + hh} V${y1 + ww / 2} A${ww / 2} ${ww / 2} 0 0 1 ${x1 + ww} ${y1 + ww / 2} V${y1 + hh} Z`} fill={style !== 'cad' ? 'url(#winGlass)' : st.glass} stroke={st.frame} strokeWidth="2.2" />
        : <rect x={x1} y={y1} width={ww} height={hh} fill={style !== 'cad' ? 'url(#winGlass)' : st.glass} stroke={st.frame} strokeWidth="2.2" />}
      {style !== 'cad' && <path d={`M${x1 + ww * 0.15} ${y1 + hh} L${x1 + ww * 0.55} ${y1 + (arch ? ww / 2 : 0)} L${x1 + ww * 0.75} ${y1 + (arch ? ww / 2 : 0)} L${x1 + ww * 0.35} ${y1 + hh} Z`} fill="#fff" opacity="0.16" />}
      {Array.from({ length: mull - 1 }, (_, i) => <line key={i} x1={x1 + ((i + 1) * ww) / mull} x2={x1 + ((i + 1) * ww) / mull} y1={y1 + (arch ? ww / 2 : 0)} y2={y1 + hh} stroke={st.frame} strokeWidth="1.2" />)}
      <line x1={x1} x2={x1 + ww} y1={y1 + hh * 0.27} y2={y1 + hh * 0.27} stroke={st.frame} strokeWidth="0.9" />
      <rect x={x1 - 5} y={y1 + hh} width={ww + 10} height={5} fill={style === 'cad' ? '#d5dbe3' : st.band} stroke="#111" strokeWidth="0.6" />
    </g>;
  };

  const feature = (() => { const up = L.floors[F > 1 ? 1 : 0]; const cand = up?.rooms.filter((r) => Math.abs(r.y) < 0.05 && !['terrace', 'porch', 'open', 'ots'].includes(r.type)).sort((a, b) => b.w - a.w)[0]; return cand ? { x: cand.x, w: cand.w } : null; })();
  const B = req?.boundary || { wall: true, height: 7, gate: 'sliding' };
  const floors = [];
  L.floors.forEach((f, i) => {
    const z0 = ffl(i), z1 = ffl(i + 1);
    const front = f.rooms.filter((r) => Math.abs(r.y) < 0.05);
    front.forEach((r) => {
      const openBay = r.type === 'porch' || r.type === 'terrace' || OPENISH.has(r.type);
      const x1 = EX(r.x), w = r.w * S;
      if (r.type === 'porch') {
        floors.push(<g key={`p${r.id}`}>
          <rect x={x1} y={EY(z1)} width={w} height={(z1 - z0 + H.plinth) * S} fill={style === 'cad' ? '#fff' : '#d9d6cf'} stroke="#111" strokeWidth="1" />
          <rect x={x1} y={EY(z1)} width={w} height={1.2 * S} fill={style === 'cad' ? '#cdd5df' : st.band} stroke="#111" strokeWidth="1" />
          {[r.x + 0.1, r.x + r.w - 1.1].map((cx, k) => <rect key={k} x={EX(cx)} y={EY(z1 - 1.2)} width={S} height={(z1 - 1.2) * S} fill={style === 'cad' ? '#cdd5df' : st.band} stroke="#111" strokeWidth="1" />)}
        </g>);
      } else if (r.type === 'terrace') {
        floors.push(<g key={`t${r.id}`}>
          <rect x={x1} y={EY(z0 + 3.5)} width={w} height={3.5 * S} fill="none" stroke="#111" strokeWidth="1.2" />
          {Array.from({ length: Math.floor(r.w / 0.8) }, (_, k) => <line key={k} x1={x1 + k * 0.8 * S} x2={x1 + k * 0.8 * S} y1={EY(z0 + 3.5)} y2={EY(z0)} stroke="#111" strokeWidth="0.8" />)}
        </g>);
      } else if (!openBay) {
        floors.push(<rect key={`w${r.id}`} x={x1} y={EY(z1)} width={w} height={(z1 - z0) * S} fill={st.glassWall ? 'url(#cw)' : st.brick ? 'url(#brick)' : style !== 'cad' ? 'url(#wallGrad)' : st.wall} stroke="#111" strokeWidth="1.2" />);
        if (st.classic) floors.push(<g key={`pil${r.id}`}>{[r.x, r.x + r.w - 1].map((px, k) => <g key={k}><rect x={EX(px)} y={EY(z1 - 0.2)} width={S} height={(z1 - z0 - 0.2) * S} fill="#f6f0e2" stroke="#111" strokeWidth="0.8" /><rect x={EX(px) - 3} y={EY(z1 - 0.2)} width={S + 6} height={6} fill="#fff" stroke="#111" strokeWidth="0.8" /><rect x={EX(px) - 3} y={EY(z0 + 0.5)} width={S + 6} height={0.5 * S} fill="#fff" stroke="#111" strokeWidth="0.8" /></g>)}</g>);
      }
    });
    // floor band
    if (style !== 'cad') floors.push(<rect key={`bsh${i}`} x={EX(0)} y={EY(z1) + S * 0.9} width={L.W * S} height={S * 0.7} fill="#000" opacity="0.12" />);
    floors.push(<rect key={`band${i}`} x={EX(0)} y={EY(z1)} width={L.W * S} height={S * 0.9} fill={style === 'cad' ? '#fff' : st.band} stroke="#111" strokeWidth="1.4" />);
    if (!st.glassWall) ev.windows.filter((w) => w.floor === i && !w.vertical && Math.abs(w.y1) < 0.05).forEach((w, k) => {
      const room = f.rooms.find((r) => r.name === w.room);
      const width = Math.min(Math.max(3, w.x2 - w.x1), room ? room.w - 2 : 6);
      const cx = (w.x1 + w.x2) / 2;
      floors.push(<Window key2={`win${i}-${k}`} key={`win${i}-${k}`} x={cx - width / 2} w={width} z={z0 + 3} h={room?.type === 'drawing' || room?.type === 'lounge' ? 5 : 4.5} />);
    });
    if (i === 0) ev.doors.filter((d) => d.floor === 0 && d.into === 'STREET').forEach((d, k) => {
      const room = f.rooms.find((r) => r.name === d.room);
      if (room?.type === 'porch') return;
      const cx = (d.x1 + d.x2) / 2;
      floors.push(<g key={`door${k}`}>
        <rect x={EX(cx - 1.75)} y={EY(z0 + 7.5)} width={3.5 * S} height={7.5 * S} fill={st.door} stroke="#111" strokeWidth="1.6" />
        <line x1={EX(cx)} x2={EX(cx)} y1={EY(z0 + 7.5)} y2={EY(z0)} stroke={style === 'cad' ? '#111' : '#2b1a0e'} strokeWidth="1" />
        {[0, 1, 2].map((s) => <rect key={s} x={EX(cx - 2.6 + s * 0.3)} y={EY(z0 - s * 0.8)} width={(5.2 - s * 0.6) * S} height={0.8 * S} fill="#e3e6ea" stroke="#111" strokeWidth="0.8" />)}
      </g>);
    });
  });

  // parapet + mumty
  const topF = L.floors[F - 1];
  const stair = topF?.rooms.find((r) => r.type === 'stair');
  const jaaliPanel = st.jaali && stair;

  const levels = [
    ['ROAD LVL', 0],
    ['PLINTH / GROUND FFL', H.plinth],
    ...L.floors.slice(1).map((f, i) => [`${f.name.toUpperCase()} FFL`, ffl(i + 1)]),
    ['ROOF SLAB LVL', roof],
    ['PARAPET TOP', roof + H.parapet],
    ...(stair ? [['MUMTY TOP', roof + H.mumty]] : []),
  ];

  return (
    <svg ref={ref} viewBox={`0 0 ${vbW} ${vbH}`} className="h-full w-full" xmlns="http://www.w3.org/2000/svg" style={{ fontFamily: 'Schibsted Grotesk, Arial, sans-serif' }}>
      <defs>
        <pattern id="brick" width={2 * S * 0.75} height={S * 0.5} patternUnits="userSpaceOnUse">
          <rect width={2 * S * 0.75} height={S * 0.5} fill={st.wall} />
          <path d={`M0 ${S * 0.5} H${2 * S * 0.75} M0 ${S * 0.25} H${2 * S * 0.75} M${S * 0.75} 0 V${S * 0.25} M0 ${S * 0.25} V${S * 0.5} M${S * 1.5} ${S * 0.25} V${S * 0.5}`} stroke="#8c3f26" strokeWidth="0.7" />
        </pattern>
        <pattern id="jaali" width={S * 1.2} height={S * 1.2} patternUnits="userSpaceOnUse">
          <rect width={S * 1.2} height={S * 1.2} fill="#efe6d2" />
          <path d={`M${S * 0.6} 0 L${S * 1.2} ${S * 0.6} L${S * 0.6} ${S * 1.2} L0 ${S * 0.6} Z`} fill="none" stroke="#7d6844" strokeWidth="1.2" />
          <circle cx={S * 0.6} cy={S * 0.6} r={S * 0.16} fill="#7d6844" />
        </pattern>
        <pattern id="stone" width={S * 2} height={S} patternUnits="userSpaceOnUse"><rect width={S * 2} height={S} fill="#9a958c" /><path d={`M0 ${S} H${S * 2} M${S} 0 V${S}`} stroke="#6f6a62" strokeWidth="1" /></pattern>
        <pattern id="tiles" width={S * 0.8} height={S * 0.6} patternUnits="userSpaceOnUse"><rect width={S * 0.8} height={S * 0.6} fill="#b5522e" /><path d={`M0 ${S * 0.6} Q${S * 0.4} ${S * 0.1} ${S * 0.8} ${S * 0.6}`} fill="none" stroke="#7a2f15" strokeWidth="1" /></pattern>
        <pattern id="cw" width={S * 4} height={S * 5.5} patternUnits="userSpaceOnUse">
          <rect width={S * 4} height={S * 5.5} fill="url(#glassGrad)" />
          <path d={`M0 0 V${S * 5.5} M0 ${S * 2.75} H${S * 4}`} stroke={st.frame} strokeWidth="2" />
          <path d={`M${S * 0.6} ${S * 0.4} L${S * 1.8} ${S * 0.4} L${S * 0.4} ${S * 2.2} Z`} fill="#ffffff" opacity="0.18" />
        </pattern>
        <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a9c6dc" /><stop offset="1" stopColor="#5d86a6" /></linearGradient>
        <linearGradient id="winGlass" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#dbe9f3" /><stop offset="0.45" stopColor={st.glass} /><stop offset="1" stopColor="#4d6f8a" /></linearGradient>
        <linearGradient id="wallGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={st.wall} /><stop offset="1" stopColor={st.wall} stopOpacity="0.82" /></linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8db56f" /><stop offset="1" stopColor="#6d9653" /></linearGradient>
        <filter id="drop" x="-5%" y="-5%" width="115%" height="115%"><feDropShadow dx="6" dy="4" stdDeviation="5" floodColor="#000" floodOpacity="0.22" /></filter>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe3f3" /><stop offset="1" stopColor="#fbf6ec" /></linearGradient>
      </defs>
      <rect width={vbW} height={vbH} fill={style === 'cad' ? '#fff' : 'url(#sky)'} />
      {style !== 'cad' && [EX(-ox) + 2 * S, EX(L.W + ox) - 2 * S].map((tx, k) => <g key={k} opacity="0.95"><rect x={tx - 4} y={EY(10)} width={8} height={10 * S} fill="#5e4630" /><circle cx={tx} cy={EY(15)} r={4.6 * S} fill="#5d8a4b" /><circle cx={tx - 2.4 * S} cy={EY(12.5)} r={3 * S} fill="#6f9a5a" /><circle cx={tx + 2.6 * S} cy={EY(13)} r={3.2 * S} fill="#7aa665" /><circle cx={tx + S} cy={EY(16.5)} r={2.6 * S} fill="#87b371" opacity="0.8" /></g>)}
      {/* ground */}
      <rect x={ML - 20} y={EY(0)} width={SW * S + 40} height={S * 1.2} fill={style !== 'cad' ? '#b9b3a6' : '#eef1f5'} />
      {style !== 'cad' && <rect x={ML - 20} y={EY(0.6)} width={SW * S + 40} height={S * 0.6} fill="url(#grass)" />}
      {/* plinth */}
      <rect x={EX(0)} y={EY(H.plinth)} width={L.W * S} height={H.plinth * S} fill={style === 'cad' ? '#e3e8ef' : '#8d8a84'} stroke="#111" strokeWidth="1.2" />
      <g filter={style !== 'cad' ? 'url(#drop)' : undefined}>{floors}</g>
      {/* style features */}
      {(() => {
        const bay = feature;
        if (!bay || F < 1) return null;
        const zA = F > 1 ? ffl(1) : H.plinth, zB = roof;
        if (style === 'modern') return <g>
          <rect x={EX(bay.x) - 8} y={EY(zB + 0.6)} width={bay.w * S + 16} height={(zB - zA + 0.6) * S} fill="none" stroke={st.band} strokeWidth={12} />
          {Array.from({ length: Math.max(3, Math.floor(bay.w / 1.2)) }, (_, k) => <rect key={k} x={EX(bay.x + 0.5 + k * 1.2)} y={EY(zB)} width={0.35 * S} height={(zB - zA) * S} fill="#8a5a36" opacity="0.92" />)}
          <rect x={EX(0)} y={EY(H.plinth + H.storey)} width={Math.min(bay.x, 6) * S} height={H.storey * S} fill="url(#stone)" stroke="#111" strokeWidth="0.8" />
        </g>;
        if (style === 'jaali') return <rect x={EX(bay.x + 0.6)} y={EY(zB - 0.6)} width={(bay.w - 1.2) * S} height={(zB - zA - 1.2) * S} fill="url(#jaali)" opacity="0.92" stroke="#4a3b2a" strokeWidth="2" />;
        if (style === 'brick') return <g>{Array.from({ length: Math.floor((zB - zA) / 0.7) }, (_, k) => <rect key={k} x={EX(bay.x + 0.8)} y={EY(zB - 0.8 - k * 0.7)} width={(bay.w - 1.6) * S} height={0.3 * S} fill="#7a4a2a" />)}</g>;
        return null;
      })()}
      {st.arch && L.floors.map((f, i) => <path key={`eave${i}`} d={`M${EX(0) - 14} ${EY(ffl(i + 1)) + 4} L${EX(0) + 6} ${EY(ffl(i + 1)) - 16} H${EX(L.W) - 6} L${EX(L.W) + 14} ${EY(ffl(i + 1)) + 4} Z`} fill="url(#tiles)" stroke="#6e2d17" strokeWidth="1" />)}
      {st.classic && <rect x={EX(0) - 10} y={EY(roof + 0.2)} width={L.W * S + 20} height={0.9 * S} fill="#fff" stroke="#111" strokeWidth="1.2" />}
      {/* parapet */}
      <rect x={EX(0)} y={EY(roof + H.parapet)} width={L.W * S} height={H.parapet * S} fill={style === 'cad' ? '#f1f4f8' : st.brick ? 'url(#brick)' : st.wall} stroke="#111" strokeWidth="1.4" />
      {st.arch && <rect x={EX(0) - 4} y={EY(roof + H.parapet) - 6} width={L.W * S + 8} height={8} fill={st.accent} />}
      {(st.glassWall || req?.kind === 'commercial') && <g><rect x={EX(L.W * 0.15)} y={EY(roof + H.parapet - 0.4)} width={L.W * 0.7 * S} height={(H.parapet - 0.8) * S} fill="#1f2630" rx="4" /><text x={EX(L.W / 2)} y={EY(roof + H.parapet / 2) + 6} textAnchor="middle" fontSize={Math.min(26, H.parapet * S * 0.55)} fontWeight="800" fill="#f5d27a" letterSpacing="3">{String(req?.building || 'PAKLAND').toUpperCase()}</text></g>}
      {style === 'modern' && <rect x={EX(0)} y={EY(roof + H.parapet)} width={L.W * S} height={S * 0.9} fill={st.band} />}
      {stair && <g>
        <rect x={EX(stair.x)} y={EY(roof + H.mumty)} width={stair.w * S} height={(H.mumty - H.parapet) * S} fill={jaaliPanel ? 'url(#jaali)' : style === 'cad' ? '#fff' : st.wall} stroke="#111" strokeWidth="1.6" />
        <rect x={EX(stair.x) - 8} y={EY(roof + H.mumty) - 10} width={stair.w * S + 16} height={10} fill="#111" />
        <rect x={EX(stair.x + stair.w / 2 - 2)} y={EY(roof + H.mumty + 3.2)} width={4 * S} height={3 * S} fill={style === 'cad' ? '#fff' : '#3d6fb0'} stroke="#111" strokeWidth="1" />
        <text x={EX(stair.x + stair.w / 2)} y={EY(roof + H.mumty + 1.3)} textAnchor="middle" fontSize="8" fill={style === 'cad' ? '#111' : '#fff'} fontWeight="700">TANK</text>
      </g>}
      {/* boundary wall + gate in the foreground (from the interview) */}
      {B.wall !== false && (site.front || 0) > 0 && (() => {
        const bh = Math.max(4, Math.min(9, +B.height || 7));
        const gr = L.floors[0].rooms.find((r) => r.type === 'porch' && Math.abs(r.y) < 0.05) || L.floors[0].rooms.find((r) => Math.abs(r.y) < 0.05 && (r.type === 'reception' || r.type === 'lobby')) || L.floors[0].rooms[0];
        const gx = gr.x, gw = Math.min(gr.w, req?.kind === 'commercial' ? 16 : gr.w);
        const solid = style === 'cad' ? '#fff' : st.brick ? 'url(#brick)' : st.wall;
        const segs = [[-ox, gx], [gx + gw, L.W + ox]].filter(([a, b2]) => b2 - a > 0.5);
        return <g>
          {segs.map(([a2, b2], k) => <g key={k}>
            <rect x={EX(a2)} y={EY(bh)} width={(b2 - a2) * S} height={bh * S} fill={solid} stroke="#111" strokeWidth="1.2" opacity="0.97" />
            <rect x={EX(a2) - 3} y={EY(bh) - 6} width={(b2 - a2) * S + 6} height={6} fill={style === 'cad' ? '#ccd3dc' : st.band} stroke="#111" strokeWidth="0.8" />
            {Array.from({ length: Math.floor((b2 - a2) / 8) + 1 }, (_, j) => <rect key={j} x={EX(a2 + j * 8) - 4} y={EY(bh + 0.8)} width={1.1 * S} height={(bh + 0.8) * S} fill={style === 'cad' ? '#e3e8ef' : st.band} stroke="#111" strokeWidth="0.8" />)}
          </g>)}
          {B.guardRoom && <g><rect x={EX(gx + gw + 0.5)} y={EY(bh + 2.5)} width={7 * S} height={(bh + 2.5) * S} fill={style === 'cad' ? '#fff' : st.wall} stroke="#111" strokeWidth="1.4" /><rect x={EX(gx + gw + 2)} y={EY(bh)} width={4 * S} height={2.4 * S} fill={st.glass} stroke="#111" /><text x={EX(gx + gw + 4)} y={EY(bh + 2.5) - 4} textAnchor="middle" fontSize="9" fontWeight="700">GUARD</text></g>}
          <g>
            {B.gate === 'swing'
              ? [0, 1].map((k) => <g key={k}><rect x={EX(gx + k * gw / 2)} y={EY(bh - 0.5)} width={(gw / 2) * S} height={(bh - 0.5) * S} fill="#2b2f36" opacity="0.88" stroke="#111" strokeWidth="1.6" />{Array.from({ length: 4 }, (_, j) => <line key={j} x1={EX(gx + k * gw / 2)} x2={EX(gx + (k + 1) * gw / 2)} y1={EY(bh - 0.5 - (j + 1) * (bh / 5))} y2={EY(bh - 0.5 - (j + 1) * (bh / 5))} stroke="#888" strokeWidth="1" />)}</g>)
              : B.gate === 'grille'
                ? <g>{Array.from({ length: Math.floor(gw / 0.5) }, (_, k) => <line key={k} x1={EX(gx + k * 0.5)} x2={EX(gx + k * 0.5)} y1={EY(bh - 0.5)} y2={EY(0)} stroke="#111" strokeWidth="1" />)}<rect x={EX(gx)} y={EY(bh - 0.5)} width={gw * S} height={(bh - 0.5) * S} fill="none" stroke="#111" strokeWidth="1.6" /></g>
                : <g><rect x={EX(gx)} y={EY(bh - 0.5)} width={gw * S} height={(bh - 0.5) * S} fill="#3a3f47" opacity="0.92" stroke="#111" strokeWidth="1.6" />{Array.from({ length: Math.floor(gw / 0.6) }, (_, k) => <line key={k} x1={EX(gx + k * 0.6)} x2={EX(gx + k * 0.6)} y1={EY(bh - 0.5)} y2={EY(0)} stroke="#6b7280" strokeWidth="0.8" />)}<line x1={EX(gx) - 10} x2={EX(gx + gw) + 10} y1={EY(0.3)} y2={EY(0.3)} stroke="#111" strokeWidth="2" /></g>}
            <text x={EX(gx + gw / 2)} y={EY(bh - 0.5) - 6} textAnchor="middle" fontSize="9" fontWeight="700">{String(B.gate || 'sliding').toUpperCase()} GATE · WALL {bh} FT</text>
          </g>
        </g>;
      })()}
      <line x1={ML - 30} x2={ML + SW * S + 40} y1={EY(0)} y2={EY(0)} stroke="#111" strokeWidth="3" />
      {/* level markers */}
      {levels.map(([name, z]) => (
        <g key={name}>
          <line x1={ML - 12} x2={ML + SW * S + 30} y1={EY(z)} y2={EY(z)} stroke="#9aa3ae" strokeWidth="0.8" strokeDasharray="5 4" />
          <path d={`M${ML - 30} ${EY(z) - 9} L${ML - 14} ${EY(z)} L${ML - 30} ${EY(z) + 9} Z`} fill="#111" />
          <text x={ML - 36} y={EY(z) + 4} textAnchor="end" fontSize="10" fontWeight="700">{name}  ({z === 0 ? '±' : '+'}{fmt(z)})</text>
        </g>
      ))}
      {/* total height + width */}
      <g stroke="#111" strokeWidth="1" fontSize="10.5" fontWeight="700">
        <line x1={ML + SW * S + 60} x2={ML + SW * S + 60} y1={EY(0)} y2={EY(levels.at(-1)[1])} />
        <text x={ML + SW * S + 78} y={(EY(0) + EY(levels.at(-1)[1])) / 2} transform={`rotate(-90 ${ML + SW * S + 78} ${(EY(0) + EY(levels.at(-1)[1])) / 2})`} textAnchor="middle" stroke="none">TOTAL HEIGHT: {fmt(levels.at(-1)[1])}</text>
        <line x1={EX(0)} x2={EX(L.W)} y1={EY(0) + 44} y2={EY(0) + 44} />
        <text x={(EX(0) + EX(L.W)) / 2} y={EY(0) + 62} textAnchor="middle" stroke="none">BUILDING WIDTH: {fmt(L.W)}</text>
      </g>
      <text x={vbW / 2} y={vbH - 16} textAnchor="middle" fontSize="12.5" fontWeight="800">
        FRONT ELEVATION (STREET SIDE)  |  {F} STOREY{F > 1 ? 'S' : ''}  |  PLOT {fmt(SW)} × {fmt(site.depth)}  |  STYLE: {st.label.toUpperCase()}  |  SCALE 1/8" = 1'-0"
      </text>
      {style === 'cad' && <rect x={EX(0)} y={EY(roof)} width="0" height="0" {...line} />}
    </svg>
  );
});

export default ElevationView;
