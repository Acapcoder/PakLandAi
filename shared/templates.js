// Code-only layout generator. Used as a known-good starting point for Gemini
// and as a safety net when the AI is unavailable. Labelled "template" in the UI.

const BED = 10, BATH = 4.5;

function bedRow(n, W, door, startIdx, depth) {
  // Pairs: [bath, bed] then [bed, bath] so baths sit at the outer walls.
  if (n <= 0) return null;
  const cols = [];
  for (let i = 0; i < n; i++) {
    const b = { name: `BED ROOM ${startIdx + i}`, type: 'bedroom', width: BED, door };
    const t = { name: `BATH ${startIdx + i}`, type: 'bath', width: BATH, door: b.name };
    if (i % 2 === 0) cols.push(t, b); else cols.push(b, t);
  }
  const used = cols.reduce((s, c) => s + c.width, 0);
  const extra = (W - used) / n;
  cols.forEach((c) => { if (c.type === 'bedroom') c.width = +(c.width + extra).toFixed(2); });
  return { depth, cols };
}

// Commercial / institutional layout from a programme (req.program comes from the knowledge base or the interview).
// Each floor: front rooms | full-width corridor | back rooms with the stair (and lift) stacked at one end.
const CMIN = { classroom: 14, lab: 12, library: 12, ward: 11, icu: 12, ot: 14, consult: 9, nurse: 6, pharmacy: 8, gym: 15, changing: 7, toilet: 6, cafe: 10, staff: 10, office: 9, reception: 10, waiting: 10, store: 5 };
const CAREA = { classroom: 290, lab: 230, library: 250, ward: 200, gym: 360, cafe: 150, ot: 250, icu: 190, reception: 120, waiting: 140, consult: 95, pharmacy: 90, toilet: 55, nurse: 60 };
const GROUND_FIRST = ['reception', 'waiting', 'pharmacy', 'consult', 'lab', 'cafe', 'office', 'gym', 'changing'];
export function commercialScript(req, variant = 'A', tight = false, forcedFloors = null) {
  const W = req.plot.width, D = req.plot.depth;
  const maxF = Math.max(1, Math.min(4, Math.floor(((req.site?.maxHeight || 45) - 2.5) / 11) || 3));
  const F = Math.max(1, Math.min(maxF, forcedFloors || req.floors || 2));
  const corr = /hospital|clinic|school|nursing|college/i.test(req.building || '') ? 7 : 6;
  const back = Math.max(14, Math.round((D - corr) / 2));
  const front = Math.max(12, D - corr - back);
  const stairW = F > 1 ? 8 : 0, liftW = F > 1 && W >= 36 ? 6 : 0;
  // Expand the programme into units, one per room.
  const units = [];
  (req.program || []).forEach((p) => { for (let i = 0; i < (+p.count || 1); i++) units.push({ type: p.type, name: (+p.count || 1) > 1 ? `${p.name} ${i + 1}` : p.name }); });
  units.sort((a, b) => (GROUND_FIRST.includes(b.type) ? 1 : 0) - (GROUND_FIRST.includes(a.type) ? 1 : 0));
  const toilets = units.filter((u) => u.type === 'toilet');
  let rest = units.filter((u) => u.type !== 'toilet');
  const wOf = (u, depth) => {
    const minW = CMIN[u.type] || 8;
    const areaW = CAREA[u.type] ? Math.ceil(CAREA[u.type] / Math.max(depth, 10)) : 0;
    return tight ? Math.max(minW, areaW) : Math.max(minW, Math.ceil((areaW || minW) * 1.05));
  };
  const fill = (avail, depth, pool) => {
    const cols = [];
    let used = 0;
    for (let i = 0; i < pool.length && used < avail; ) {
      const w = wOf(pool[i], depth);
      if (used + w <= avail + 1e-6) { cols.push({ ...pool[i], width: w }); used += w; pool.splice(i, 1); } else i++;
    }
    if (cols.length && used < avail) { const extra = (avail - used) / cols.length; cols.forEach((c) => (c.width = +(c.width + extra).toFixed(2))); }
    return cols;
  };
  const floors = [];
  for (let i = 0; i < F; i++) {
    const hall = i === 0 ? 'MAIN CORRIDOR' : `CORRIDOR ${i}`;
    // front row
    let frontCols;
    if (i === 0) {
      const rec = rest.find((u) => u.type === 'reception') || { type: 'reception', name: 'RECEPTION' };
      rest = rest.filter((u) => u !== rec);
      const rw = Math.max(10, Math.min(18, Math.round(W * 0.28)));
      frontCols = [{ ...rec, width: rw, door: 'STREET' }, ...fill(W - rw, front, rest)];
    } else frontCols = fill(W, front, rest);
    if (!frontCols.length) frontCols = [{ name: i ? `TERRACE ${i}` : 'ENTRANCE LOBBY', type: i ? 'terrace' : 'lobby', width: W }];
    // back row: stair/lift (only if multi-storey), a toilet if any are left, then remaining rooms
    const core = [];
    if (stairW) core.push({ name: 'STAIR', type: 'stair', width: stairW });
    if (liftW) core.push({ name: 'LIFT', type: 'lift', width: liftW });
    const t = toilets.shift();
    if (t) core.push({ ...t, width: Math.max(6, Math.ceil(55 / Math.max(back, 10))) });
    // If this is the last floor and more toilets remain, place them too
    if (i === F - 1) {
      while (toilets.length) {
        const tw = Math.max(6, Math.ceil(55 / Math.max(back, 10)));
        if (core.reduce((s, c) => s + c.width, 0) + tw > W - 8) break;
        core.push({ ...toilets.shift(), width: tw });
      }
    }
    const coreW = core.reduce((s, c) => s + c.width, 0);
    let backCols = fill(Math.max(0, W - coreW), back, rest);
    if (!backCols.length && W - coreW >= 5) backCols = [{ name: `STORE ${i + 1}`, type: 'store', width: W - coreW }];
    else if (!backCols.length && core.length) core[core.length - 1].width += Math.max(0, W - coreW);
    const rows = [
      { depth: front, cols: frontCols },
      { depth: corr, cols: [{ name: hall, type: 'corridor', width: W, door: i === 0 ? frontCols[0].name : 'STAIR' }] },
      { depth: back, cols: [...core, ...backCols] },
    ];
    rows.forEach((r, ri) => r.cols.forEach((c) => { if (!c.door && ri !== 1) c.door = hall; }));
    floors.push({ name: i === 0 ? 'Ground floor' : `Floor ${i}`, rows });
  }
  if ((rest.length || toilets.length) && !tight) return commercialScript(req, variant, true, F);
  // If the full programme still doesn't fit on F floors, automatically add a floor (up to maxF) like a practical architect.
  if ((rest.length || toilets.length) && F < maxF) return commercialScript(req, variant, true, F + 1);
  const script = { plot: { width: W, depth: D }, floors };
  if (variant === 'B') script.floors.forEach((f) => f.rows.forEach((r) => r.cols.reverse()));
  return script;
}

export function templateScript(req, variant = 'A') {
  if (req.kind === 'commercial') return commercialScript(req, variant);
  const W = req.plot.width, D = req.plot.depth, F = Math.max(1, Math.min(3, req.floors || 1));
  let front = D >= 80 ? 20 : 18;
  let back = D >= 60 ? 16 : 14;
  // Short envelopes (after setbacks): keep the 12 ft stair band, shrink front (≥16 for a car) and back (≥11) first.
  const minFront = req.porch !== false ? 16 : 12;
  let short = 12 - (D - front - back);
  while (short > 0 && (front > minFront || back > 11)) {
    if (back > 11) { back -= 0.5; short -= 0.5; }
    if (short > 0 && front > minFront) { front -= 0.5; short -= 0.5; }
  }
  let mid = Math.max(12, Math.min(16, D - front - back));
  let lawn = D - front - back - mid;
  // A pool needs about 12 ft of open lawn: take it from the back and middle bands down to their minimums.
  if (req.pool) { while (lawn < 12 && (back > 11 || mid > 12 || front > minFront)) { if (back > 11) back -= 0.5; else if (mid > 12) mid -= 0.5; else front -= 0.5; lawn += 0.5; } }
  // Very short envelopes: never squeeze the 12 ft stair band; take the shortfall from the back (≥9) then the front (≥14).
  while (lawn < 0 && (back > 9 || front > 14)) { if (back > 9) back -= 0.5; else front -= 0.5; lawn += 0.5; }
  if (lawn < 6) { mid += Math.max(0, lawn); lawn = 0; }
  const stairW = W >= 30 ? 8 : 7, well = 5, kitchenW = 10;
  const porch = req.porch !== false && W >= 25;

  // Bedroom capacity per row.
  const per = (w) => Math.max(0, Math.floor(w / (BED + BATH)));
  const capG = per(W - kitchenW);
  const capU = per(W);
  const total = req.bedrooms || 3;
  const frontCap = F === 1 && !porch ? per(W - 24) : 0;
  const caps = [capG + frontCap];
  for (let i = 1; i < F; i++) caps.push(2 * capU);
  const dist = caps.map(() => 0);
  if (req.bedroomsPerFloor) dist.fill(req.bedroomsPerFloor);
  else {
    // Round robin, upper floors first, within each floor's capacity.
    let left = total;
    const order = [...caps.keys()].slice(1).concat(0);
    while (left > 0 && order.some((i) => dist[i] < caps[i])) {
      for (const i of order) if (left > 0 && dist[i] < caps[i]) { dist[i]++; left--; }
    }
    if (left > 0) dist[F - 1] += left; // over capacity: the checks will say so
  }

  const floors = [];
  // Ground floor
  const g = [];
  let groundBeds = dist[0];
  let frontBeds = 0;
  if (groundBeds > capG) frontBeds = Math.min(groundBeds - capG, frontCap);
  const frontCols = [];
  if (porch) {
    const pw = Math.max(12, Math.round(W * 0.45));
    frontCols.push({ name: 'CAR PORCH', type: 'porch', width: pw, door: 'STREET' });
    frontCols.push({ name: 'DRAWING ROOM', type: 'drawing', width: W - pw, door: 'STREET' });
  } else {
    frontCols.push({ name: 'ENTRANCE LOBBY', type: 'lobby', width: Math.max(11, W - 13 - frontBeds * (BED + BATH)), door: 'STREET' });
    frontCols.push({ name: 'DRAWING ROOM', type: 'drawing', width: 13, door: 'STREET' });
    if (frontBeds) frontCols.push(...bedRow(frontBeds, frontBeds * (BED + BATH), 'LOUNGE', capG + 1, front).cols);
  }
  g.push({ depth: front, cols: frontCols });
  g.push({ depth: mid, cols: [
    { name: 'STAIR', type: 'stair', width: stairW, door: 'LOUNGE' },
    { name: 'LOUNGE', type: 'lounge', width: W - stairW - well, door: porch ? 'CAR PORCH' : 'ENTRANCE LOBBY' },
    { name: 'LIGHT WELL', type: 'open', width: well },
  ] });
  const gb = Math.min(groundBeds - frontBeds, capG);
  const backCols = gb ? bedRow(gb, W - kitchenW, 'LOUNGE', 1, back).cols : [];
  backCols.push({ name: 'KITCHEN', type: 'kitchen', width: gb ? kitchenW : W, door: 'LOUNGE' });
  g.push({ depth: back, cols: backCols });
  if (lawn && req.pool && lawn >= 10) {
    const pw = Math.max(10, Math.min(W - 6, Math.round(W * 0.6)));
    g.push({ depth: lawn, cols: [{ name: 'SWIMMING POOL', type: 'pool', width: pw }, { name: 'POOL DECK', type: 'open', width: W - pw }] });
  } else if (lawn) g.push({ depth: lawn, cols: [{ name: 'BACK LAWN', type: 'open', width: W }] });
  floors.push({ name: 'Ground floor', rows: g });

  // Upper floors
  let idx = groundBeds + 1;
  for (let i = 1; i < F; i++) {
    const n = dist[i];
    const nf = Math.min(n, capU), nb = Math.min(n - nf, capU);
    const lounge = 'FAMILY LOUNGE';
    const rows = [];
    rows.push(nf ? bedRow(nf, W, lounge, idx, front) : { depth: front, cols: [{ name: 'FRONT TERRACE', type: 'terrace', width: W, door: lounge }] });
    idx += nf;
    rows.push({ depth: mid, cols: [
      { name: 'STAIR', type: 'stair', width: stairW, door: lounge },
      { name: lounge, type: 'lounge', width: W - stairW - well, door: 'STAIR' },
      { name: 'LIGHT WELL', type: 'open', width: well },
    ] });
    if (nb) {
      const r = bedRow(nb, nb === capU ? W : nb * (BED + BATH), lounge, idx, back);
      if (nb < capU) r.cols.push({ name: 'BACK TERRACE', type: 'terrace', width: W - nb * (BED + BATH), door: lounge });
      rows.push(r);
    } else rows.push({ depth: back, cols: [{ name: 'KITCHENETTE', type: 'kitchen', width: Math.min(W - 6, stairW + kitchenW), door: lounge }, { name: 'BACK TERRACE', type: 'terrace', width: W - Math.min(W - 6, stairW + kitchenW), door: lounge }] }); // kitchenette spans past the stair so it shares a wall with the lounge
    idx += nb;
    floors.push({ name: ['Ground floor', 'First floor', 'Second floor'][i], rows });
  }

  const script = { plot: { width: W, depth: D }, floors };
  if (req.basement) {
    // Basement under the built part: theatre in front, hall with the stair under the main stair, services at the back.
    const hall = 'BASEMENT HALL';
    const sw = Math.round(W * 0.4), lw = Math.max(5, Math.round(W * 0.25));
    script.basement = { rows: [
      { depth: front, cols: [{ name: 'HOME THEATRE', type: 'theatre', width: W, door: hall }] },
      { depth: mid, cols: [{ name: 'STAIR', type: 'stair', width: stairW, door: hall }, { name: hall, type: 'corridor', width: W - stairW, door: 'STAIR' }] },
      { depth: back, cols: [{ name: 'STORE', type: 'store', width: sw, door: hall }, { name: 'LAUNDRY', type: 'laundry', width: lw, door: hall }, { name: 'SERVANT ROOM', type: 'servant', width: W - sw - lw, door: hall }] },
    ] };
  }
  if (variant === 'B') { script.floors.forEach((f) => f.rows.forEach((r) => r.cols.reverse())); script.basement?.rows.forEach((r) => r.cols.reverse()); }
  return script;
}
