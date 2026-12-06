// Feasibility agent (code, no AI): checks a request against the knowledge-base limits before designing.
// Returns items the architect must tell the client about: "block" = not possible as asked, "warn" = possible with a compromise.
import { KB, heightRule } from './knowledge.js';
import { MIN, normType } from './engine.js';

const rule = (f) => KB.find((e) => e.params?.feature === f);

export function feasibility(req = {}) {
  const items = [];
  if (!req.plot) return { ok: true, items };
  const marla = req.marla || Math.round(((req.site?.width || req.plot.width) * (req.site?.depth || req.plot.depth)) / 225);
  const W = req.plot.width, D = req.plot.depth; // buildable envelope when setbacks are known
  const floors = req.floors || 1;
  const cap = rule('capacity').params;
  const H = heightRule().params;
  const maxH = req.site?.maxHeight || 38;
  const maxFloors = Math.floor((maxH - H.plinth) / H.storey); // roof slab level must stay under the height cap

  if (floors > maxFloors) items.push({ level: 'block', key: 'floors', msg: `${floors} floors exceed the ${maxH} ft height limit; ${maxFloors} floors is the most allowed here.`, fix: `Use ${maxFloors} floors.`, rule: heightRule().title });

  if (req.pool) {
    const p = rule('pool');
    const spare = D - 44; // ground floor needs about 44 ft of depth for front rooms, stair band and back rooms
    if (marla < p.params.minMarla) items.push({ level: 'block', key: 'pool', msg: `A swimming pool is not practical on ${marla} marla: it needs an open lawn of about ${p.params.minOpenDepth} × ${p.params.minWidth} ft, which needs ${p.params.minMarla} marla or more.`, fix: 'Drop the pool, or plan a rooftop plunge pool with a structural engineer.', rule: p.title });
    else if (spare < p.params.minOpenDepth) items.push({ level: 'warn', key: 'pool', msg: `The pool needs ${p.params.minOpenDepth} ft of open lawn; after the house this plot leaves about ${Math.max(0, Math.round(spare))} ft, so the back rooms get smaller.`, fix: 'Accept smaller back rooms, or drop the pool.', rule: p.title });
  }
  if (req.basement) {
    const b = rule('basement');
    if (marla < b.params.minMarla) items.push({ level: 'block', key: 'basement', msg: `Societies do not approve a basement on ${marla} marla: digging next to attached neighbours undermines their foundations. Basements are allowed from ${b.params.minMarla} marla.`, fix: 'Use an extra floor or a store on the roof instead.', rule: b.title });
  }

  // A car porch needs 16 ft, the stair band 12 ft and the back rooms at least 10 ft of buildable depth.
  if (req.kind !== 'commercial' && req.porch !== false && D < 38) items.push({ level: 'block', key: 'porch', msg: `After setbacks the buildable depth is only ${Math.round(D)} ft; a car porch (16 ft) + stair (12 ft) + rooms behind (10 ft) need 38 ft.`, fix: 'Park on the street or in front of the gate and use the front for an entrance lobby; or ask for a smaller front setback (corner plots often get one).', rule: KB.find((e) => /porch/i.test(e.title))?.title || 'Car porch and gate' });

  const perFloor = W * D * cap.efficiency;
  if (req.kind === 'commercial') {
    const need = (req.program || []).reduce((s, p) => s + (MIN[normType(p.type, p.name)]?.[1] || 100) * (+p.count || 1), 0) * cap.circulation;
    const have = perFloor * floors;
    if (need > have * 1.02) items.push({ level: 'block', key: 'program', msg: `The room programme needs about ${Math.round(need).toLocaleString()} sq ft; ${floors} floor${floors > 1 ? 's' : ''} on this plot give about ${Math.round(have).toLocaleString()} sq ft.`, fix: `Add ${Math.ceil(need / perFloor) - floors} floor(s) (within the height limit) or reduce the programme.`, rule: rule('capacity').title });
  } else if (req.bedrooms) {
    const need = req.bedrooms * cap.bedroomWithBath + cap.common + (req.drawing ? cap.drawing : 0) + (req.porch !== false ? 180 : 0);
    const have = perFloor * floors;
    if (need > have * 1.05) {
      const fit = Math.max(1, Math.floor((have - cap.common - (req.drawing ? cap.drawing : 0) - (req.porch !== false ? 180 : 0)) / cap.bedroomWithBath));
      const moreFloors = Math.min(maxFloors, Math.ceil(need / perFloor));
      items.push({ level: 'block', key: 'bedrooms', msg: `${req.bedrooms} bedrooms with baths need about ${Math.round(need).toLocaleString()} sq ft; ${floors} floor${floors > 1 ? 's' : ''} on ${marla} marla give about ${Math.round(have).toLocaleString()} sq ft.`, fix: moreFloors > floors ? `Build ${moreFloors} floors, or keep ${fit} bedrooms.` : `Keep ${fit} bedrooms on this plot.`, rule: rule('capacity').title });
    }
  }
  return { ok: !items.some((i) => i.level === 'block'), items };
}
