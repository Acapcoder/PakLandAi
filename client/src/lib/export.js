import { evaluate, floorName } from '../../../shared/engine.js';

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// AutoCAD R12 ASCII DXF, units feet. Floors side by side.
export function toDxf(script, req) {
  const r = evaluate(script, req);
  const L = r.layout;
  const out = ['0', 'SECTION', '2', 'ENTITIES'];
  const line = (layer, x1, y1, x2, y2) => out.push('0', 'LINE', '8', layer, '10', x1.toFixed(3), '20', y1.toFixed(3), '30', '0', '11', x2.toFixed(3), '21', y2.toFixed(3), '31', '0');
  const text = (layer, x, y, h, s) => out.push('0', 'TEXT', '8', layer, '10', x.toFixed(3), '20', y.toFixed(3), '30', '0', '40', String(h), '1', s);
  L.floors.forEach((f, i) => {
    const ox = i * (L.W + 15);
    line('PLOT', ox, 0, ox + L.W, 0); line('PLOT', ox + L.W, 0, ox + L.W, L.D); line('PLOT', ox + L.W, L.D, ox, L.D); line('PLOT', ox, L.D, ox, 0);
    text('TEXT', ox, -4, 1.5, `${floorName(i).toUpperCase()}  ${L.W}' x ${L.D}'`);
    f.rooms.forEach((rm) => {
      const [x, y, w, h] = [ox + rm.x, rm.y, rm.w, rm.h];
      line('WALLS', x, y, x + w, y); line('WALLS', x + w, y, x + w, y + h); line('WALLS', x + w, y + h, x, y + h); line('WALLS', x, y + h, x, y);
      text('TEXT', x + 0.6, y + h / 2, 0.9, rm.name);
      text('DIMS', x + 0.6, y + h / 2 - 1.4, 0.6, `${rm.w.toFixed(1)}' x ${rm.h.toFixed(1)}'`);
    });
    r.doors.filter((d) => d.floor === i).forEach((d) => line('DOORS', ox + d.x1, d.y1, ox + d.x2, d.y2));
    r.windows.filter((d) => d.floor === i).forEach((d) => line('WINDOWS', ox + d.x1, d.y1, ox + d.x2, d.y2));
  });
  out.push('0', 'ENDSEC', '0', 'EOF');
  return out.join('\n');
}

export const pkr = (v) => {
  if (v >= 1e7) return `PKR ${(v / 1e7).toFixed(2)} crore`;
  if (v >= 1e5) return `PKR ${(v / 1e5).toFixed(1)} lakh`;
  return `PKR ${Math.round(v).toLocaleString('en-PK')}`;
};
