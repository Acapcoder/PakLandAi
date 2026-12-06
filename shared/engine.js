// Naqsha AI geometry engine: no AI here.
// Turns a layout script (rows of rooms per floor) into exact rectangles,
// places doors and windows, and runs every physical check.
// Shared by the Node server and the React client.

export const TYPE_INFO = {
  porch: { label: 'Car porch', color: '#d9d4cb' },
  lobby: { label: 'Lobby', color: '#ece6db' },
  drawing: { label: 'Drawing room', color: '#f1dfc9' },
  lounge: { label: 'Lounge', color: '#f5e7c6' },
  dining: { label: 'Dining', color: '#f3e2c0' },
  bedroom: { label: 'Bedroom', color: '#dbe6d3' },
  bath: { label: 'Bath', color: '#cfe0e6' },
  kitchen: { label: 'Kitchen', color: '#efd2c4' },
  stair: { label: 'Stair', color: '#d6d0e2' },
  corridor: { label: 'Corridor', color: '#ebe7df' },
  study: { label: 'Study', color: '#e1e3cf' },
  store: { label: 'Store', color: '#e2ddd5' },
  servant: { label: 'Servant room', color: '#e2ddd5' },
  laundry: { label: 'Laundry', color: '#d9e2e4' },
  open: { label: 'Open to sky', color: '#cfe3c4' },
  ots: { label: 'OTS shaft', color: '#e8efe4' },
  reception: { label: 'Reception', color: '#efe3cf' },
  waiting: { label: 'Waiting hall', color: '#f2e8d4' },
  office: { label: 'Office', color: '#e4e6d5' },
  classroom: { label: 'Classroom', color: '#dfe8f2' },
  lab: { label: 'Lab', color: '#dbe9ec' },
  library: { label: 'Library', color: '#e8e1d0' },
  ward: { label: 'Ward', color: '#dcebe1' },
  icu: { label: 'ICU', color: '#d6e6ea' },
  ot: { label: 'Operation theatre', color: '#d3e3ee' },
  consult: { label: 'Consultation room', color: '#e3ece0' },
  nurse: { label: 'Nurse station', color: '#eae4d6' },
  pharmacy: { label: 'Pharmacy', color: '#e6e0ee' },
  gym: { label: 'Gym floor', color: '#e2e0ea' },
  changing: { label: 'Changing room', color: '#d9e4e8' },
  toilet: { label: 'Public toilets', color: '#cfe0e6' },
  cafe: { label: 'Cafe', color: '#f1e1cc' },
  staff: { label: 'Staff room', color: '#e4e6d5' },
  lift: { label: 'Lift', color: '#cfcbd8' },
  wash: { label: 'Wash area', color: '#e3ebe6' },
  terrace: { label: 'Terrace', color: '#e4ead9' },
  pool: { label: 'Swimming pool', color: '#bfe1f0' },
  parking: { label: 'Basement parking', color: '#dcd8d0' },
  theatre: { label: 'Home theatre', color: '#e3dcec' },
};

const SYN = [
  [/swimming|\bpool\b|plunge/, 'pool'],
  [/basement parking|car park|parking bay/, 'parking'],
  [/home theat|cinema|media room/, 'theatre'],
  [/class ?room|lecture|tutorial/, 'classroom'],
  [/\blab\b|laboratory|skills? lab|demo room|simulation/, 'lab'],
  [/library|reading/, 'library'],
  [/\bicu\b|intensive|ccu|nicu/, 'icu'],
  [/operation|\bot\b|theatre|theater|surgery/, 'ot'],
  [/ward|patient room|recovery|private room/, 'ward'],
  [/consult|opd|clinic room|examination|exam room|doctor/, 'consult'],
  [/nurs(e|ing) station|nurse counter/, 'nurse'],
  [/pharmacy|dispensary|chemist/, 'pharmacy'],
  [/gym|workout|fitness|cardio|weights|studio|yoga/, 'gym'],
  [/changing|locker/, 'changing'],
  [/toilets|washrooms|toilet block|restrooms/, 'toilet'],
  [/cafe|cafeteria|canteen|juice|food court/, 'cafe'],
  [/staff ?room|faculty|common room/, 'staff'],
  [/reception|front desk|registration/, 'reception'],
  [/waiting|lounge area|hall/, 'waiting'],
  [/office|admin|principal|director|accounts|manager/, 'office'],
  [/\blift\b|elevator/, 'lift'],
  [/ots|shaft|open to sky/, 'ots'],
  [/wash ?area|rear yard|service yard|back yard|laundry yard/, 'wash'],
  [/porch|garage|parking/, 'porch'],
  [/lobby|entr|foyer|passage/, 'lobby'],
  [/drawing|guest|baithak/, 'drawing'],
  [/lounge|tv|family|living/, 'lounge'],
  [/dining/, 'dining'],
  [/bath|toilet|wash|wc/, 'bath'],
  [/bed|master|kids|room/, 'bedroom'],
  [/kitchen/, 'kitchen'],
  [/stair/, 'stair'],
  [/corridor|hall/, 'corridor'],
  [/study|office/, 'study'],
  [/store/, 'store'],
  [/servant|maid|quarter/, 'servant'],
  [/laundry/, 'laundry'],
  [/lawn|garden|court|well|open|sky|yard/, 'open'],
  [/terrace|balcony|roof/, 'terrace'],
];

import { placeFurniture } from './furniture.js';

export function normType(type, name = '') {
  const t = String(type || '').toLowerCase().trim();
  if (TYPE_INFO[t]) return t;
  const s = `${t} ${String(name).toLowerCase()}`;
  for (const [re, v] of SYN) if (re.test(s)) return v;
  return 'store';
}

// Type for a free-text extra ("servant quarter", "pool"), or null when nothing matches.
export function matchType(text = '') {
  const t = String(text).toLowerCase().trim();
  if (TYPE_INFO[t]) return t;
  for (const [re, v] of SYN) if (re.test(t)) return v;
  return null;
}
export const floorOf = (L, i) => (i === -1 ? L.basement : L.floors[i]);

// Through these a person may walk on the way to another room.
const PASSABLE = new Set(['porch', 'lobby', 'drawing', 'lounge', 'dining', 'corridor', 'open', 'terrace', 'wash', 'parking', 'theatre']);
export const OPENISH = new Set(['open', 'ots', 'pool']);
PASSABLE.add('reception'); PASSABLE.add('waiting');
export const COMMERCIAL = new Set(['reception', 'waiting', 'office', 'classroom', 'lab', 'library', 'ward', 'icu', 'ot', 'consult', 'nurse', 'pharmacy', 'gym', 'changing', 'toilet', 'cafe', 'staff', 'lift']);
const NEEDS_LIGHT = new Set(['bedroom', 'lounge', 'kitchen', 'drawing', 'dining', 'study', 'classroom', 'office', 'ward', 'library', 'consult', 'gym', 'staff', 'cafe']);
const LIGHT_SOURCES = new Set(['open', 'ots', 'wash', 'terrace', 'porch', 'pool']);
// [shortest side, smallest area, longest side]
export const MIN = {
  bedroom: [10, 110, 0], bath: [4.5, 30, 0], kitchen: [7, 56, 0], lounge: [10, 130, 0],
  drawing: [10, 120, 0], dining: [8, 80, 0], stair: [6.5, 0, 12], porch: [9.5, 150, 16],
  corridor: [3.5, 0, 0], study: [8, 70, 0], store: [3.5, 15, 0], servant: [8, 70, 0],
  classroom: [14, 280, 0], lab: [12, 220, 0], library: [12, 220, 0], ward: [11, 180, 0], icu: [12, 180, 0], ot: [14, 250, 0], consult: [9, 90, 0], nurse: [6, 40, 0], pharmacy: [7, 70, 0], gym: [15, 350, 0], changing: [6, 50, 0], toilet: [5, 45, 0], cafe: [10, 140, 0], staff: [9, 90, 0], office: [8, 80, 0], reception: [8, 90, 0], waiting: [9, 110, 0], lift: [5, 25, 0],
  lobby: [4, 0, 0], laundry: [4, 20, 0], wash: [3.5, 0, 0], ots: [3, 12, 0],
  pool: [8, 120, 15], parking: [9.5, 160, 16], theatre: [10, 120, 0],
};
const E = 0.05;
const DOOR_MIN = 3;

export const fmt = (v) => {
  const inch = Math.round(v * 12);
  return `${Math.floor(inch / 12)}'-${inch % 12}"`;
};
export const floorName = (i) => i === -1 ? 'Basement' : ['Ground floor', 'First floor', 'Second floor', 'Third floor'][i] || `Floor ${i}`;

// ---------- layout ----------
export function layout(script) {
  const W = +script?.plot?.width || 0;
  const D = +script?.plot?.depth || 0;
  const floors = (script?.floors || []).map((f, fi) => {
    const rows = (f.rows || []).filter((r) => +r.depth > 0 && (r.cols || []).length);
    const sum = rows.reduce((s, r) => s + +r.depth, 0) || 1;
    const k = fi === 0 || sum > D ? D / sum : 1;
    let y = 0;
    const rooms = [];
    rows.forEach((row, ri) => {
      const h = +row.depth * k;
      const cols = row.cols.filter((c) => +c.width > 0);
      const csum = cols.reduce((s, c) => s + +c.width, 0) || 1;
      let x = 0;
      cols.forEach((c, ci) => {
        const w = (+c.width * W) / csum;
        const mk = (o, yy, hh, si) => ({
          id: `${fi}-${ri}-${ci}${si === undefined ? '' : '-' + si}`,
          name: String(o.name || 'ROOM').toUpperCase().trim(),
          type: normType(o.type, o.name),
          door: o.door ? String(o.door).toUpperCase().trim() : '',
          furniture: Array.isArray(o.furniture) ? o.furniture : typeof o.furniture === 'string' ? o.furniture.split(/[,\s]+/).filter(Boolean) : null,
          x, y: yy, w, h: hh, floor: fi, row: ri, col: ci, sub: si,
        });
        const split = (c.split || []).filter((p) => +p.depth > 0);
        if (split.length) {
          // A column divided front-to-back into sub-rooms (e.g. BATH over REAR YARD).
          const ssum = split.reduce((t, p) => t + +p.depth, 0);
          let yy = y;
          split.forEach((p, si) => { const hh = (+p.depth * h) / ssum; rooms.push(mk(p, yy, hh, si)); yy += hh; });
        } else rooms.push(mk(c, y, h));
        x += w;
      });
      y += h;
    });
    return { index: fi, name: f.name || floorName(fi), rooms, depth: y };
  });
  let basement = null;
  if (script?.basement && (script.basement.rows || []).length) {
    // The basement is laid out like an upper floor (never deeper than the plot) and numbered -1.
    const b = layout({ plot: { width: W, depth: D }, floors: [{ name: 'Basement', rows: script.basement.rows }, { rows: [] }] }).floors[0];
    const sum = b.depth, k = sum > D ? 1 : 1;
    basement = { ...b, index: -1, name: 'Basement', basement: true, rooms: b.rooms.map((r) => ({ ...r, floor: -1, id: `b${r.id}` })), depth: sum * k };
  }
  return { W, D, floors, basement };
}

// Shared wall segment between two rectangles, or null.
export function shared(a, b) {
  const near = (p, q) => Math.abs(p - q) < E;
  let x = null;
  if (near(a.x + a.w, b.x)) x = b.x;
  else if (near(b.x + b.w, a.x)) x = a.x;
  if (x !== null) {
    const lo = Math.max(a.y, b.y), hi = Math.min(a.y + a.h, b.y + b.h);
    if (hi - lo > E) return { len: hi - lo, x1: x, y1: lo, x2: x, y2: hi, vertical: true };
  }
  let y = null;
  if (near(a.y + a.h, b.y)) y = b.y;
  else if (near(b.y + b.h, a.y)) y = a.y;
  if (y !== null) {
    const lo = Math.max(a.x, b.x), hi = Math.min(a.x + a.w, b.x + b.w);
    if (hi - lo > E) return { len: hi - lo, x1: lo, y1: y, x2: hi, y2: y, vertical: false };
  }
  return null;
}

const overlapArea = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

function openingOn(seg, width) {
  const w = Math.min(width, seg.len - 0.6);
  if (seg.vertical) {
    const m = (seg.y1 + seg.y2) / 2;
    return { x1: seg.x1, y1: m - w / 2, x2: seg.x1, y2: m + w / 2, vertical: true };
  }
  const m = (seg.x1 + seg.x2) / 2;
  return { x1: m - w / 2, y1: seg.y1, x2: m + w / 2, y2: seg.y1, vertical: false };
}

// ---------- checks ----------
export function evaluate(script, req = {}) {
  const L = layout(script);
  const checks = [];
  const add = (id, label, issues) => checks.push({ id, label, pass: issues.length === 0, issues });
  const doors = [];
  const windows = [];

  const ALL = L.basement ? [L.basement, ...L.floors] : L.floors;
  const structIssues = [];
  if (!L.W || !L.D) structIssues.push({ msg: 'The plot has no width or depth.' });
  if (!L.floors.length) structIssues.push({ msg: 'The design has no floors.' });
  ALL.forEach((f) => {
    if (!f.rooms.length) structIssues.push({ floor: f.index, msg: `${f.name} has no rooms.` });
    const seen = new Set();
    f.rooms.forEach((r) => {
      if (seen.has(r.name)) structIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: two rooms are called ${r.name}; names must be unique on a floor.` });
      seen.add(r.name);
    });
  });
  add('structure', 'Script is complete', structIssues);

  // Doors
  const doorIssues = [];
  const adj = new Map();
  ALL.forEach((f) => {
    const byName = new Map(f.rooms.map((r) => [r.name, r]));
    f.rooms.forEach((r) => adj.set(r, []));
    f.rooms.forEach((r) => {
      if (OPENISH.has(r.type) && !r.door) return;
      if (!r.door) {
        doorIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} has no door.` });
        return;
      }
      if (r.door === 'STREET') {
        if (f.index !== 0) doorIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} opens to the street, but it is on an upper floor.` });
        else if (r.y > E) doorIssues.push({ floor: f.index, room: r.name, msg: `${r.name} opens to the street but is not in the front row.` });
        else {
          r.street = true;
          const seg = { len: r.w, x1: r.x, y1: 0, x2: r.x + r.w, y2: 0, vertical: false };
          doors.push({ floor: f.index, room: r.name, into: 'STREET', ...openingOn(seg, r.type === 'porch' ? Math.min(r.w - 1, 10) : 3.5) });
        }
        return;
      }
      const t = byName.get(r.door);
      if (!t) {
        doorIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} has a door into ${r.door}, which does not exist on this floor.` });
        return;
      }
      const seg = shared(r, t);
      if (!seg || seg.len < DOOR_MIN - E) {
        doorIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name}'s door into ${t.name} has no shared wall of at least 3 ft (${seg ? fmt(seg.len) : 'not touching'}).` });
        return;
      }
      adj.get(r).push(t);
      adj.get(t).push(r);
      doors.push({ floor: f.index, room: r.name, into: t.name, ...openingOn(seg, r.type === 'bath' ? 2.5 : 3) });
    });
  });
  add('doors', 'Every door sits on a real shared wall', doorIssues);

  // Access
  const accessIssues = [];
  ALL.forEach((f) => {
    const starts = f.index === 0 ? f.rooms.filter((r) => r.street) : f.rooms.filter((r) => r.type === 'stair' || r.type === 'lift');
    if (!starts.length) {
      accessIssues.push({ floor: f.index, msg: f.index === 0 ? 'No room opens to the street, so nobody can enter the house.' : `${f.name} has no stair, so nobody can reach it.` });
      return;
    }
    const reach = (any) => {
      const seen = new Set(starts);
      const q = [...starts];
      while (q.length) {
        const r = q.shift();
        const pass = any || PASSABLE.has(r.type) || starts.includes(r);
        for (const n of adj.get(r) || []) {
          if (seen.has(n)) continue;
          // Private rooms may lead only to their own attached space: bath or balcony off a bedroom, wash area or store off a kitchen.
          const attached = n.door === r.name && (
            (r.type === 'bedroom' && (n.type === 'bath' || n.type === 'terrace' || n.type === 'wash')) ||
            (r.type === 'kitchen' && (n.type === 'wash' || n.type === 'store' || n.type === 'laundry')));
          if (!pass && !attached) continue;
          seen.add(n);
          q.push(n);
        }
      }
      return seen;
    };
    const ok = reach(false), loose = reach(true);
    f.rooms.forEach((r) => {
      if (OPENISH.has(r.type) || ok.has(r)) return;
      accessIssues.push({
        floor: f.index, room: r.name,
        msg: loose.has(r)
          ? `${f.name}: ${r.name} can only be reached by walking through a bedroom, bath, kitchen or the stair.`
          : `${f.name}: ${r.name} cannot be reached from the ${f.index === 0 ? 'street' : 'stair'}.`,
      });
    });
  });
  add('access', 'Every room can be reached without walking through private rooms', accessIssues);

  // Daylight
  const lightIssues = [];
  ALL.forEach((f) => {
    f.rooms.forEach((r) => {
      if (!NEEDS_LIGHT.has(r.type)) return;
      if (f.basement && r.type !== 'bedroom') return; // basements are ventilated mechanically; only bedrooms need a sunken court
      if (f.basement && r.type === 'bedroom') { if (!f.rooms.some((o) => (o.type === 'open' || o.type === 'ots') && shared(r, o)?.len >= 3)) lightIssues.push({ floor: f.index, room: r.name, msg: `Basement: ${r.name} needs a sunken court or light shaft beside it.` }); return; }
      const segs = [];
      if (r.y < E) segs.push({ len: r.w, x1: r.x, y1: 0, x2: r.x + r.w, y2: 0, vertical: false });
      if (Math.abs(r.y + r.h - f.depth) < E) segs.push({ len: r.w, x1: r.x, y1: f.depth, x2: r.x + r.w, y2: f.depth, vertical: false });
      f.rooms.forEach((o) => {
        if (o === r || !LIGHT_SOURCES.has(o.type)) return;
        const s = shared(r, o);
        if (s && s.len >= 3) segs.push(s);
      });
      const best = segs.sort((a, b) => b.len - a.len)[0];
      if (!best || best.len < 3) lightIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} has no window on open air (front, back, lawn, light well or terrace).` });
      else windows.push({ floor: f.index, room: r.name, ...openingOn(best, Math.min(5, best.len * 0.5)) });
    });
  });
  add('daylight', 'Bedrooms, lounge and kitchen get a window on open air', lightIssues);

  // Sizes
  const sizeIssues = [];
  ALL.forEach((f) =>
    f.rooms.forEach((r) => {
      const m = MIN[r.type];
      if (!m) return;
      const s = Math.min(r.w, r.h), l = Math.max(r.w, r.h), a = r.w * r.h;
      if (s < m[0] - E) sizeIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} is only ${fmt(s)} across; a ${TYPE_INFO[r.type].label.toLowerCase()} needs ${fmt(m[0])}.` });
      else if (a < m[1] - 0.5) sizeIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} is ${Math.round(a)} sq ft; it needs at least ${m[1]} sq ft.` });
      else if (l < m[2] - E) sizeIssues.push({ floor: f.index, room: r.name, msg: `${f.name}: ${r.name} is only ${fmt(l)} long; it needs ${fmt(m[2])}${r.type === 'stair' ? ' for its steps' : ' for a car'}.` });
    })
  );
  add('sizes', 'Rooms are big enough for their use', sizeIssues);

  // Furniture
  const furn = placeFurniture({ ...L, floors: ALL }, doors);
  add('furniture', 'Every listed bed, sofa, counter, WC and car fits clear of door swings', furn.issues);

  // Stair stacking + overhangs
  const stackIssues = [];
  for (let i = 1; i < L.floors.length; i++) {
    const below = L.floors[i - 1], here = L.floors[i];
    const sb = below.rooms.filter((r) => r.type === 'stair');
    const sh = here.rooms.filter((r) => r.type === 'stair');
    if (!sb.length) stackIssues.push({ floor: below.index, msg: `${below.name} needs a stair up to ${here.name}.` });
    else if (sh.length) {
      const okStack = sh.some((a) => sb.some((b) => overlapArea(a, b) >= 0.6 * Math.min(a.w * a.h, b.w * b.h)));
      if (!okStack) stackIssues.push({ floor: here.index, room: sh[0].name, msg: `${here.name}: the stair does not sit on top of the stair below.` });
    }
    const support = below.rooms.filter((r) => !OPENISH.has(r.type));
    here.rooms.forEach((r) => {
      if (OPENISH.has(r.type)) return;
      const held = support.reduce((s, b) => s + overlapArea(r, b), 0);
      if (held < 0.9 * r.w * r.h) stackIssues.push({ floor: here.index, room: r.name, msg: `${here.name}: ${r.name} hangs over empty space below (${Math.round((100 * held) / (r.w * r.h))}% supported).` });
    });
  }
  if (L.basement && L.floors[0]) {
    const sb = L.basement.rooms.filter((r) => r.type === 'stair'), sg = L.floors[0].rooms.filter((r) => r.type === 'stair');
    if (!sb.length) stackIssues.push({ floor: -1, msg: 'The basement needs a stair up to the ground floor.' });
    else if (sg.length && !sb.some((a) => sg.some((b) => overlapArea(a, b) >= 0.6 * Math.min(a.w * a.h, b.w * b.h)))) stackIssues.push({ floor: -1, room: sb[0].name, msg: 'Basement: the stair does not sit under the ground-floor stair.' });
  }
  add('stack', 'Stairs stack and nothing hangs over empty space', stackIssues);

  // Client requirements
  const reqIssues = [];
  const all = ALL.flatMap((f) => f.rooms);
  const count = (t, f) => (f ? f.rooms : all).filter((r) => r.type === t).length;
  if (req.floors && L.floors.length !== req.floors) reqIssues.push({ msg: `The client asked for ${req.floors} floor(s); the design has ${L.floors.length}.` });
  if (req.bedrooms && count('bedroom') < req.bedrooms) reqIssues.push({ msg: `The client asked for ${req.bedrooms} bedrooms; the design has ${count('bedroom')}.` });
  if (req.bedroomsPerFloor) L.floors.forEach((f) => {
    if (count('bedroom', f) < req.bedroomsPerFloor) reqIssues.push({ floor: f.index, msg: `${f.name} needs ${req.bedroomsPerFloor} bedrooms; it has ${count('bedroom', f)}.` });
  });
  if (req.attachedBaths) all.filter((r) => r.type === 'bedroom').forEach((b) => {
    const f = floorOf(L, b.floor);
    if (!f.rooms.some((x) => x.type === 'bath' && x.door === b.name)) reqIssues.push({ floor: b.floor, room: b.name, msg: `${f.name}: ${b.name} has no attached bath (a bath whose door opens into it).` });
  });
  if (req.porch === true && !count('porch')) reqIssues.push({ msg: 'The client asked for a car porch.' });
  if (req.porch === false && count('porch')) reqIssues.push({ msg: 'The client asked for no car porch.' });
  if (req.drawing && !count('drawing')) reqIssues.push({ msg: 'The client asked for a drawing room.' });
  if (req.kind !== 'commercial' && L.floors[0] && !count('kitchen', L.floors[0])) reqIssues.push({ floor: 0, msg: 'The ground floor needs a kitchen.' });
  (req.program || []).forEach((p) => {
    const t = normType(p.type, p.name);
    const have = count(t);
    if (have < (+p.count || 1)) reqIssues.push({ msg: `The programme needs ${p.count || 1} × ${p.name || TYPE_INFO[t]?.label || t}; the design has ${have}.` });
  });
  (req.extras || []).forEach((x) => {
    const t = matchType(x);
    if (t && !count(t)) reqIssues.push({ msg: `The client asked for a ${TYPE_INFO[t]?.label.toLowerCase() || x}.` });
  });
  if (req.basement && !L.basement?.rooms.length) reqIssues.push({ floor: -1, msg: 'The client asked for a basement.' });
  if (req.pool && !count('pool')) reqIssues.push({ msg: 'The client asked for a swimming pool.' });
  add('requirements', "The client's requirements are met", reqIssues);

  const issues = checks.flatMap((c) => c.issues);
  return { layout: L, doors, windows, furniture: furn.items, checks, issues, pass: issues.length === 0 };
}

// ---------- deterministic door repair ----------
// Re-points doors that don't sit on a shared wall to the best touching room. Returns { script, fixes }.
const DOOR_PREF = ['corridor', 'lobby', 'lounge', 'dining', 'drawing', 'porch', 'terrace'];
export function autoFixDoors(script, req = {}) {
  const s = structuredClone(script);
  const fixes = [];
  for (let pass = 0; pass < 2; pass++) {
    const L = layout(s);
    const ev = evaluate(s, req);
    const broken = new Set(ev.issues.filter((i) => /door|cannot be reached|walking through/.test(i.msg) && i.room).map((i) => `${i.floor}|${i.room}`));
    if (!broken.size) break;
    L.floors.forEach((f) => {
      const hasBath = new Set(f.rooms.filter((r) => r.type === 'bath').map((r) => r.door));
      f.rooms.forEach((r) => {
        if (!broken.has(`${f.index}|${r.name}`) || OPENISH.has(r.type)) return;
        const touching = f.rooms.filter((o) => o !== r).map((o) => ({ o, s: shared(r, o) })).filter((t) => t.s && t.s.len >= DOOR_MIN);
        let pick = null;
        if (r.type === 'bath') pick = touching.find((t) => t.o.type === 'bedroom' && !hasBath.has(t.o.name)) || touching.find((t) => t.o.type === 'bedroom');
        if (!pick) {
          for (const ty of DOOR_PREF) { pick = touching.find((t) => t.o.type === ty); if (pick) break; }
        }
        if (!pick && r.type === 'stair' && f.index > 0) return;
        let target = pick?.o.name;
        if (!target && f.index === 0 && r.y < E && PASSABLE.has(r.type)) target = 'STREET';
        if (!target || target === r.door) return;
        const parentCol = s.floors[f.index].rows.filter((row) => +row.depth > 0 && (row.cols || []).length)[r.row].cols.filter((c) => +c.width > 0)[r.col];
        const col = r.sub === undefined ? parentCol : (parentCol?.split || []).filter((p) => +p.depth > 0)[r.sub];
        if (!col) return;
        fixes.push(`${f.name}: ${r.name} door ${r.door || 'none'} → ${target}`);
        col.door = target;
        if (r.type === 'bath' && pick?.o.type === 'bedroom') hasBath.add(target);
      });
    });
  }
  return { script: s, fixes };
}

// ---------- summaries ----------
export function stats(L) {
  const FL = L.basement ? [L.basement, ...L.floors] : L.floors;
  const all = FL.flatMap((f) => f.rooms);
  const covered = (f) => f.rooms.filter((r) => !OPENISH.has(r.type) && r.type !== 'terrace' && r.type !== 'wash').reduce((s, r) => s + r.w * r.h, 0);
  return {
    bedrooms: all.filter((r) => r.type === 'bedroom').length,
    baths: all.filter((r) => r.type === 'bath').length,
    rooms: all.filter((r) => !OPENISH.has(r.type) && !['corridor', 'stair', 'lift', 'lobby', 'terrace'].includes(r.type)).length,
    floors: L.floors.length,
    perFloor: L.floors.map((f) => Math.round(covered(f))),
    covered: Math.round(FL.reduce((s, f) => s + covered(f), 0)),
    basement: !!L.basement,
    pool: all.some((r) => r.type === 'pool'),
  };
}

export function diff(oldScript, newScript) {
  const a = layout(oldScript), b = layout(newScript);
  const out = [];
  const n = Math.max(a.floors.length, b.floors.length);
  if (a.floors.length !== b.floors.length) out.push(`Floors: ${a.floors.length} → ${b.floors.length}`);
  for (let i = 0; i < n; i++) {
    const fa = a.floors[i]?.rooms || [], fb = b.floors[i]?.rooms || [];
    const fname = floorName(i);
    const ma = new Map(fa.map((r) => [r.name, r])), mb = new Map(fb.map((r) => [r.name, r]));
    fb.forEach((r) => { if (!ma.has(r.name)) out.push(`${fname}: added ${r.name} (${fmt(r.w)} × ${fmt(r.h)})`); });
    fa.forEach((r) => { if (!mb.has(r.name)) out.push(`${fname}: removed ${r.name}`); });
    fb.forEach((r) => {
      const o = ma.get(r.name);
      if (!o) return;
      if (Math.abs(o.w - r.w) > 0.2 || Math.abs(o.h - r.h) > 0.2) out.push(`${fname}: ${r.name} ${fmt(o.w)} × ${fmt(o.h)} → ${fmt(r.w)} × ${fmt(r.h)}`);
      else if (Math.abs(o.x - r.x) > 0.2 || Math.abs(o.y - r.y) > 0.2) out.push(`${fname}: ${r.name} moved`);
      if (o.door !== r.door) out.push(`${fname}: ${r.name} door now opens into ${r.door || 'nothing'}`);
    });
  }
  return out;
}
