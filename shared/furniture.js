// Furniture catalogue and placement. Every item is placed against a wall, inside its room,
// clear of door swings and of other items. Items that cannot fit become engine issues.

// w = width along the wall, d = depth from the wall (feet). opt = optional (no issue if it doesn't fit).
export const CATALOGUE = {
  queen_bed: { w: 5, d: 6.7, label: 'double bed' },
  single_bed: { w: 3.3, d: 6.5, label: 'single bed' },
  side_table: { w: 1.5, d: 1.5, opt: true },
  wardrobe: { w: 4, d: 2, label: 'wardrobe' },
  dressing: { w: 3, d: 1.5, opt: true },
  sofa_3: { w: 6.5, d: 2.8, label: '3-seat sofa' },
  sofa_2: { w: 4.6, d: 2.8, label: '2-seat sofa', opt: true },
  armchair: { w: 2.6, d: 2.6, opt: true },
  coffee_table: { w: 3.4, d: 1.8, center: true, opt: true },
  tv_console: { w: 5, d: 1.4, opt: true },
  dining_6: { w: 6, d: 4.4, center: true, label: 'dining table for 6' },
  dining_4: { w: 4.4, d: 4, center: true, label: 'dining table for 4' },
  counter: { w: 0, d: 2, label: 'kitchen counter' }, // length fitted to the wall
  fridge: { w: 2.5, d: 2.4, opt: true },
  wc: { w: 1.7, d: 2.4, label: 'WC' },
  basin: { w: 1.8, d: 1.4, opt: true },
  shower: { w: 3, d: 3, opt: true },
  car: { w: 6.3, d: 14.5, center: true, label: 'car' },
  desk: { w: 4, d: 2, label: 'study desk' },
  bookshelf: { w: 3, d: 1.2, opt: true },
  washing_machine: { w: 2.3, d: 2.2, opt: true },
  prayer_mat: { w: 2.4, d: 4, center: true, opt: true },
  // commercial
  student_desk: { w: 4, d: 2.2, grid: true, gap: [1, 1.5], label: 'student desks' },
  teacher_desk: { w: 5, d: 2.5, label: 'teacher desk' },
  whiteboard: { w: 8, d: 0.4, opt: true },
  lab_bench: { w: 8, d: 2.5, label: 'lab bench' },
  hospital_bed: { w: 3.3, d: 7, repeat: true, label: 'hospital bed' },
  bedside_locker: { w: 1.6, d: 1.6, opt: true },
  ot_table: { w: 2.6, d: 7, center: true, label: 'operating table' },
  equipment: { w: 3, d: 2, opt: true },
  reception_desk: { w: 7, d: 2.5, label: 'reception counter' },
  chair_row: { w: 6, d: 2, repeat: true, opt: true },
  office_desk: { w: 5, d: 2.5, label: 'office desk' },
  exam_couch: { w: 2.3, d: 6, label: 'examination couch' },
  nurse_counter: { w: 6, d: 2.5, label: 'nurse counter' },
  shelf: { w: 6, d: 1.5, repeat: true, opt: true },
  treadmill: { w: 3, d: 6.5, grid: true, gap: [1.5, 2], label: 'treadmills' },
  weight_rack: { w: 6, d: 2, label: 'weights rack' },
  bench_press: { w: 4, d: 6, opt: true },
  locker: { w: 6, d: 1.6, repeat: true, label: 'lockers' },
  wc_cubicle: { w: 3, d: 5, repeat: true, label: 'WC cubicles' },
  basin_counter: { w: 5, d: 1.8, opt: true },
  cafe_table: { w: 3.5, d: 3.5, grid: true, gap: [1.5, 1.5], label: 'cafe tables' },
  reading_table: { w: 6, d: 3.5, grid: true, gap: [2, 2], label: 'reading tables' },
  plant: { w: 1.5, d: 1.5, opt: true },
};

const ALIAS = {
  bed: 'queen_bed', double_bed: 'queen_bed', king_bed: 'queen_bed', master_bed: 'queen_bed', twin_bed: 'single_bed',
  sofa: 'sofa_3', couch: 'sofa_3', sofa_set: 'sofa_3', tv: 'tv_console', tv_unit: 'tv_console', table: 'coffee_table',
  dining: 'dining_6', dining_table: 'dining_6', toilet: 'wc', commode: 'wc', sink: 'counter', hob: 'counter', stove: 'counter',
  cabinet: 'wardrobe', almirah: 'wardrobe', cupboard: 'wardrobe', study_table: 'desk', washer: 'washing_machine',
};

export function defaultFurniture(r) {
  const a = r.w * r.h;
  switch (r.type) {
    case 'bedroom': return a >= 180 ? ['queen_bed', 'wardrobe', 'side_table', 'side_table', 'dressing'] : ['queen_bed', 'wardrobe', 'side_table'];
    case 'servant': return ['single_bed'];
    case 'bath': return a >= 40 ? ['wc', 'basin', 'shower'] : ['wc', 'basin'];
    case 'kitchen': return ['counter', 'fridge'];
    case 'lounge': return a >= 150 ? ['sofa_3', 'tv_console', 'coffee_table', 'armchair'] : ['sofa_3', 'tv_console', 'coffee_table'];
    case 'drawing': return ['sofa_3', 'sofa_2', 'coffee_table', 'armchair'];
    case 'dining': return [a >= 110 ? 'dining_6' : 'dining_4'];
    case 'porch': return Math.min(r.w, r.h) >= 9.5 && Math.max(r.w, r.h) >= 16 ? ['car'] : [];
    case 'study': return ['desk', 'bookshelf'];
    case 'wash': return ['washing_machine'];
    case 'theatre': return ['tv_console', 'sofa_3', 'armchair'];
    case 'parking': return ['car'];
    case 'classroom': return ['teacher_desk', 'whiteboard', 'student_desk'];
    case 'lab': return ['lab_bench', 'lab_bench', 'student_desk'];
    case 'library': return ['shelf', 'shelf', 'shelf', 'reading_table'];
    case 'ward': return Array(Math.max(1, Math.min(8, Math.floor(r.w / 8) * 2))).fill('hospital_bed').concat(['bedside_locker']);
    case 'icu': return Array(Math.max(1, Math.min(6, Math.floor(r.w / 9) * 2))).fill('hospital_bed').concat(['equipment']);
    case 'ot': return ['ot_table', 'equipment', 'equipment'];
    case 'consult': return ['office_desk', 'exam_couch'];
    case 'nurse': return ['nurse_counter'];
    case 'pharmacy': return ['reception_desk', 'shelf', 'shelf'];
    case 'reception': return ['reception_desk', 'chair_row', 'plant'];
    case 'waiting': return ['chair_row', 'chair_row', 'chair_row', 'plant'];
    case 'office': return ['office_desk', 'bookshelf'];
    case 'staff': return ['reading_table', 'bookshelf'];
    case 'gym': return ['weight_rack', 'bench_press', 'treadmill'];
    case 'changing': return ['locker', 'locker', 'shower'];
    case 'toilet': return Array(Math.max(1, Math.min(5, Math.floor(r.w / 3.5)))).fill('wc_cubicle').concat(['basin_counter']);
    case 'cafe': return ['reception_desk', 'cafe_table'];
    default: return [];
  }
}

const norm = (k) => {
  const key = String(k || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  return CATALOGUE[key] ? key : ALIAS[key] || null;
};

const hit = (a, b, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

export function placeFurniture(L, doors) {
  const items = [];
  const issues = [];
  L.floors.forEach((f) => {
    f.rooms.forEach((r) => {
      const keys = (r.furniture && r.furniture.length ? r.furniture.map(norm).filter(Boolean) : defaultFurniture(r));
      if (!keys.length) return;
      const ins = 0.25; // wall finish
      const box = { x: r.x + ins, y: r.y + ins, w: r.w - 2 * ins, h: r.h - 2 * ins };
      // Door swing zones inside this room.
      const blocked = [];
      doors.filter((d) => d.floor === f.index && (d.room === r.name || d.into === r.name)).forEach((d) => {
        const len = d.vertical ? d.y2 - d.y1 : d.x2 - d.x1;
        if (d.into === 'STREET' && r.type === 'porch') return;
        if (d.vertical) {
          const right = Math.abs(d.x1 - r.x) < 0.1; // door on the room's left wall swings to the right
          blocked.push({ x: right ? r.x : r.x + r.w - len - 0.3, y: d.y1 - 0.2, w: len + 0.3, h: len + 0.4 });
        } else {
          const up = Math.abs(d.y1 - r.y) < 0.1;
          blocked.push({ x: d.x1 - 0.2, y: up ? r.y : r.y + r.h - len - 0.3, w: len + 0.4, h: len + 0.3 });
        }
      });
      const placed = [];
      const ok = (c) => c.x >= box.x - 1e-6 && c.y >= box.y - 1e-6 && c.x + c.w <= box.x + box.w + 1e-6 && c.y + c.h <= box.y + box.h + 1e-6
        && !blocked.some((b) => hit(c, b)) && !placed.some((p) => hit(c, p, 0.25));
      // Walls: S = front (low y), N = back, W = left, E = right. Prefer walls without doors for big items.
      const walls = ['N', 'S', 'W', 'E'].map((side) => {
        const len = side === 'N' || side === 'S' ? box.w : box.h;
        const doorsOn = blocked.filter((b) => (side === 'S' && b.y <= r.y + 0.1) || (side === 'N' && b.y + b.h >= r.y + r.h - 0.1) || (side === 'W' && b.x <= r.x + 0.1) || (side === 'E' && b.x + b.w >= r.x + r.w - 0.1)).length;
        return { side, len, doorsOn };
      }).sort((a, b) => a.doorsOn - b.doorsOn || b.len - a.len);

      const along = (side, w, d, t) => side === 'S' ? { x: box.x + t, y: box.y, w, h: d } : side === 'N' ? { x: box.x + t, y: box.y + box.h - d, w, h: d }
        : side === 'W' ? { x: box.x, y: box.y + t, w: d, h: w } : { x: box.x + box.w - d, y: box.y + t, w: d, h: w };

      for (const key of keys) {
        const c = CATALOGUE[key];
        let spot = null;
        if (key === 'counter') {
          for (const wl of walls) {
            for (let len = wl.len; len >= 4.5 && !spot; len -= 0.5) {
              for (let t = 0; t + len <= wl.len + 1e-6 && !spot; t += 0.5) { const cand = along(wl.side, len, c.d, t); if (ok(cand)) spot = { ...cand, wall: wl.side }; }
            }
            if (spot) break;
          }
        } else if (c.grid) {
          // Rows of items filling the free floor (desks, treadmills, cafe tables). Counts as placed if at least one fits.
          const [gx, gy] = c.gap || [1, 1];
          let n = 0;
          for (let y = box.y + 1.5; y + c.d <= box.y + box.h - 1 + 1e-6; y += c.d + gy) {
            for (let x = box.x + 1; x + c.w <= box.x + box.w - 0.5 + 1e-6; x += c.w + gx) {
              const cand = { x, y, w: c.w, h: c.d };
              if (ok(cand)) { placed.push(cand); items.push({ floor: f.index, room: r.name, key, ...cand, wall: 'S' }); n++; }
            }
          }
          if (!n && !c.opt) issues.push({ floor: f.index, room: r.name, msg: `${f.name}: no ${c.label} fit in ${r.name} clear of the door swings.` });
          continue;
        } else if (c.center) {
          // Centred items: try both orientations around the room centre.
          const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
          const opts = [[c.w, c.d], [c.d, c.w]].sort((a, b) => (box.w >= box.h ? b[0] - a[0] : a[0] - b[0]));
          outer: for (const [w, h] of opts) for (const [dx, dy] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2], [2, 0], [-2, 0]]) {
            const cand = { x: cx - w / 2 + dx, y: cy - h / 2 + dy, w, h };
            if (ok(cand)) { spot = { ...cand, wall: w >= h ? 'S' : 'W' }; break outer; }
          }
        } else {
          outer2: for (const wl of walls) {
            const steps = [];
            for (let t = 0; t + c.w <= wl.len + 1e-6; t += 0.5) steps.push(t);
            // beds and sofas look best centred on their wall
            const mid = (wl.len - c.w) / 2;
            steps.sort((a, b) => (/bed|sofa|tv|desk/.test(key) ? Math.abs(a - mid) - Math.abs(b - mid) : a - b));
            for (const t of steps) { const cand = along(wl.side, c.w, c.d, t); if (ok(cand)) { spot = { ...cand, wall: wl.side }; break outer2; } }
          }
        }
        if (spot) { placed.push(spot); items.push({ floor: f.index, room: r.name, key, ...spot }); }
        else if (!c.opt) issues.push({ floor: f.index, room: r.name, msg: `${f.name}: the ${c.label || key.replace('_', ' ')} does not fit in ${r.name} clear of the door swings.` });
      }
    });
  });
  return { items, issues };
}
