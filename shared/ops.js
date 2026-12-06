// Small edit operations on a layout script ("line edits"). Applied by code, so the rest of the house stays as it was.
import { layout, normType, MIN } from './engine.js';

const up = (s) => String(s || '').toUpperCase().trim();
const r2 = (v) => Math.round(v * 2) / 2;

// A basement drafted as a floor (named "Basement" or holding basement rooms) moves to script.basement.
export function liftBasement(s) {
  const bi = (s.floors || []).findIndex((f) => /basement|tehkhana/i.test(f.name || '') || (f.rows || []).some((r) => (r.cols || []).some((c) => /BASEMENT/i.test(c.name || ''))));
  if (bi >= 0 && s.floors.length > 1) { const [b] = s.floors.splice(bi, 1); if (!s.basement?.rows?.length) s.basement = { rows: b.rows || [] }; }
  return s;
}

// Rewrites widths and depths in real feet (half-foot steps) so edits are predictable.
export function normalize(script) {
  const s = structuredClone(script);
  liftBasement(s);
  const L = layout(s);
  s.floors.forEach((f, fi) => {
    f.rows = (f.rows || []).filter((r) => +r.depth > 0 && (r.cols || []).length);
    const lf = L.floors[fi];
    f.rows.forEach((row, ri) => {
      row.cols = row.cols.filter((c) => +c.width > 0);
      const rooms = lf.rooms.filter((r) => r.row === ri);
      const rowH = rooms.filter((r) => r.col === 0).reduce((t, r) => t + r.h, 0);
      if (rowH) row.depth = r2(rowH);
      row.cols.forEach((c, ci) => {
        const mine = rooms.filter((r) => r.col === ci);
        if (mine[0]) c.width = r2(mine[0].w);
        if (c.split?.length) c.split = c.split.filter((p) => +p.depth > 0).map((p, si) => ({ ...p, depth: mine[si] ? r2(mine[si].h) : p.depth }));
      });
      // keep the row exactly the plot width after rounding
      const diff = r2(s.plot.width - row.cols.reduce((t, c) => t + c.width, 0));
      if (diff && row.cols.length) row.cols.reduce((a, b) => (b.width > a.width ? b : a)).width += diff;
    });
  });
  return s;
}

function find(s, floor, name) {
  const f = s.floors[floor];
  if (!f) throw new Error(`There is no floor ${floor}.`);
  for (let ri = 0; ri < f.rows.length; ri++) {
    const ci = f.rows[ri].cols.findIndex((c) => up(c.name) === up(name));
    if (ci >= 0 && !f.rows[ri].cols[ci].split?.length) return { f, ri, ci, row: f.rows[ri], col: f.rows[ri].cols[ci] };
    for (let cj = 0; cj < f.rows[ri].cols.length; cj++) {
      const sp = f.rows[ri].cols[cj].split || [];
      const si = sp.findIndex((p) => up(p.name) === up(name));
      if (si >= 0) return { f, ri, ci: cj, si, row: f.rows[ri], col: sp[si], parent: f.rows[ri].cols[cj] };
    }
  }
  throw new Error(`There is no room called ${up(name)} on ${f.name || `floor ${floor}`}.`);
}

function neighbourCol(row, ci, prefer) {
  if (prefer) {
    const i = row.cols.findIndex((c) => up(c.name) === up(prefer));
    if (i >= 0 && i !== ci) return i;
  }
  // The neighbour with the most width to spare above its own minimum.
  const spare = (c) => c.width - (MIN[normType(c.type, c.name)]?.[0] || 3);
  const cands = [ci - 1, ci + 1].filter((i) => i >= 0 && i < row.cols.length);
  return cands.sort((a, b) => spare(row.cols[b]) - spare(row.cols[a]))[0];
}

export function applyOps(script, ops = []) {
  let s = normalize(script);
  const done = [];
  for (const op of ops) {
    const fl = Math.max(0, +op.floor || 0);
    switch (op.op) {
      case 'resize': {
        const { f, ri, ci, row, col } = find(s, fl, op.room);
        const by = +op.by || 0;
        if (op.side === 'depth') {
          let other = ri + (ri + 1 < f.rows.length ? 1 : -1);
          if (op.take_from) { try { other = find(s, fl, op.take_from).ri; } catch {} }
          if (other < 0 || other === ri) throw new Error(`${up(op.room)} has no row to take depth from.`);
          if (f.rows[other].depth - by < 4) throw new Error('Not enough depth to take from the next row.');
          row.depth += by;
          f.rows[other].depth -= by;
          if (fl === 0) {} // ground rows always fill the plot
          // keep upper floors aligned with floors that share the same row structure
          s.floors.forEach((g, gi) => {
            if (gi === fl || g.rows.length !== f.rows.length) return;
            g.rows[ri].depth += by;
            g.rows[other].depth -= by;
          });
        } else {
          const ni = neighbourCol(row, ci, op.take_from);
          if (ni === undefined) throw new Error(`${up(op.room)} has no neighbour to take width from.`);
          if (row.cols[ni].width - by < 3) throw new Error(`${up(row.cols[ni].name)} is too narrow to give ${by} ft.`);
          (find(s, fl, op.room).parent || col).width += by;
          row.cols[ni].width -= by;
        }
        done.push(`${up(op.room)} ${by >= 0 ? '+' : ''}${by} ft ${op.side === 'depth' ? 'deeper' : 'wider'}`);
        break;
      }
      case 'set_door': { find(s, fl, op.room).col.door = up(op.door); done.push(`${up(op.room)} door → ${up(op.door)}`); break; }
      case 'rename': {
        const { f, col } = find(s, fl, op.room);
        const old = up(col.name), nu = up(op.name);
        col.name = nu;
        f.rows.forEach((r) => r.cols.forEach((c) => { if (up(c.door) === old) c.door = nu; }));
        done.push(`${old} renamed ${nu}`);
        break;
      }
      case 'retype': { const { col } = find(s, fl, op.room); col.type = normType(op.type, col.name); done.push(`${up(op.room)} is now a ${col.type}`); break; }
      case 'add_room': {
        const { row, ci } = find(s, fl, op.next_to);
        const w = Math.max(3, +op.width || 5);
        const ni = neighbourCol(row, ci, op.take_from || op.next_to);
        const give = op.take_from ? ni : ci;
        if (row.cols[give].width - w < 3) throw new Error(`Not enough width next to ${up(op.next_to)} for ${up(op.name)}.`);
        row.cols[give].width -= w;
        const at = op.side === 'left' ? ci : ci + 1;
        row.cols.splice(at, 0, { name: up(op.name), type: normType(op.type, op.name), width: w, door: up(op.door) });
        done.push(`added ${up(op.name)}`);
        break;
      }
      case 'remove_room': {
        const { f, row, ci, col, si, parent } = find(s, fl, op.room);
        if (parent) {
          const sp = parent.split;
          const nb = sp[si + 1] || sp[si - 1];
          if (nb) nb.depth += col.depth;
          sp.splice(si, 1);
          if (sp.length === 1) { Object.assign(parent, { ...sp[0], width: parent.width }); delete parent.split; }
        } else if (row.cols.length === 1) {
          col.type = 'open'; col.name = 'OPEN AREA'; col.door = '';
        } else {
          const ni = neighbourCol(row, ci, op.give_to);
          row.cols[ni].width += col.width;
          row.cols.splice(ci, 1);
        }
        const gone = up(op.room);
        const heir = up(op.give_to) || '';
        f.rows.forEach((r) => r.cols.forEach((c) => { if (up(c.door) === gone) c.door = heir; }));
        done.push(`removed ${gone}`);
        break;
      }
      case 'swap': {
        const a = find(s, fl, op.a), b = find(s, fl, op.b);
        for (const k of ['name', 'type', 'door']) [a.col[k], b.col[k]] = [b.col[k], a.col[k]];
        if (up(a.col.door) === up(a.col.name)) a.col.door = up(b.col.name);
        if (up(b.col.door) === up(b.col.name)) b.col.door = up(a.col.name);
        done.push(`swapped ${up(op.a)} and ${up(op.b)}`);
        break;
      }
      case 'requirements':
        break; // handled by the caller
      default:
        throw new Error(`Unknown edit "${op.op}".`);
    }
  }
  return { script: s, done };
}

const WORDN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5 };
// Instant path for "make BED ROOM 2 3 ft wider / deeper / narrower / shorter", no AI.
export function quickOps(text, script) {
  const t = String(text).toUpperCase();
  const m = t.match(/(?:MAKE\s+)?(?:THE\s+)?(.+?)\s+(\d+(?:\.\d+)?|ONE|TWO|THREE|FOUR|FIVE|SIX|HALF)\s*(?:FT|FEET|FOOT|')\s*(WIDER|NARROWER|DEEPER|LONGER|SHORTER|SMALLER|BIGGER|LARGER)/);
  if (!m) return null;
  const by0 = /^\d/.test(m[2]) ? +m[2] : WORDN[m[2].toLowerCase()];
  const name = m[1].trim();
  const L = layout(script);
  for (const f of L.floors) {
    const room = f.rooms.find((r) => r.name === name);
    if (!room) continue;
    const shrink = /NARROWER|SHORTER|SMALLER/.test(m[3]);
    const side = /DEEPER|LONGER|SHORTER/.test(m[3]) ? 'depth' : 'width';
    return [{ op: 'resize', floor: f.index, room: name, side, by: shrink ? -by0 : by0 }];
  }
  return null;
}
