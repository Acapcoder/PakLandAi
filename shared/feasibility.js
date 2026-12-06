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
    if (marla < 5) {
      items.push({ level: 'block', key: 'pool', msg: `A swimming pool is not physically practical on ${marla} marla due to minimal footprint.`, fix: 'Drop the pool, or use a compact jacuzzi/tub inside a bath or terrace.', rule: p.title });
    } else if (marla < p.params.minMarla) {
      items.push({ level: 'warn', key: 'pool', msg: `A full-size pool is tight on ${marla} marla, but a compact plunge pool (about 7 × 10 ft) is practical.`, fix: 'Use a compact rear-courtyard plunge pool, an indoor/basement plunge pool with waterproofing & exhaust ventilation, or a structurally reinforced rooftop plunge pool.', rule: p.title });
    } else if (spare < p.params.minOpenDepth) {
      items.push({ level: 'warn', key: 'pool', msg: `A standard ${p.params.minOpenDepth} ft pool lawn leaves tighter back rooms (~${Math.max(0, Math.round(spare))} ft spare).`, fix: 'Use a compact 8 × 12 ft lap/plunge pool to keep full-size bedrooms, or trim rear room depths slightly.', rule: p.title });
    }
  }
  if (req.basement) {
    const b = rule('basement');
    if (marla < 5) {
      items.push({ level: 'block', key: 'basement', msg: `A basement is not practical on ${marla} marla because excavation is too close to neighbouring foundations on both sides.`, fix: 'Add an upper floor or rooftop mumty room instead.', rule: b.title });
    } else if (marla < b.params.minMarla) {
      items.push({ level: 'warn', key: 'basement', msg: `On ${marla} marla, a full wall-to-wall basement can affect neighbouring foundations and may need society NOC.`, fix: 'Plan a partial/central basement set back 3–4 ft from shared walls with engineered shoring & waterproofing (great for a compact indoor plunge pool or lounge), and confirm with your society.', rule: b.title });
    }
  }

  // A car porch needs 16 ft, the stair band 12 ft and the back rooms at least 10 ft of buildable depth.
  if (req.kind !== 'commercial' && req.porch !== false && D < 28) {
    items.push({ level: 'block', key: 'porch', msg: `After setbacks the buildable depth is only ${Math.round(D)} ft, which cannot fit both a car porch and living rooms.`, fix: 'Park outside the gate and use the front for an entrance lobby.', rule: KB.find((e) => /porch/i.test(e.title))?.title || 'Car porch and gate' });
  } else if (req.kind !== 'commercial' && req.porch !== false && D < 38) {
    items.push({ level: 'warn', key: 'porch', msg: `Buildable depth is ${Math.round(D)} ft — tight for a full 16 ft porch plus deep back rooms.`, fix: 'Use a compact 14–15 ft hatchback porch or open driveway, and keep the stair compact along one side.', rule: KB.find((e) => /porch/i.test(e.title))?.title || 'Car porch and gate' });
  }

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
