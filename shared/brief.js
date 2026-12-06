// Reads a plain-words brief (English or Roman Urdu mix) into requirements. Rules only, no AI.

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chay: 6, chhe: 6 };
const NUM = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|teen|char|chaar|panch|paanch|chay|chhe)';
const num = (s) => (/^\d+$/.test(s) ? +s : WORDS[s.toLowerCase()]);

// Common society plot sizes (width = frontage, depth), in feet.
const PLOTS = { 3: [20, 34], 4: [25, 36], 5: [25, 45], 6: [25, 54], 7: [30, 52], 8: [30, 60], 10: [35, 65], 12: [40, 68], 14: [40, 79], 20: [50, 90] };

export function plotFor(marla) {
  if (PLOTS[marla]) return PLOTS[marla];
  const area = marla * 225;
  const w = Math.round(Math.sqrt(area / 1.8));
  return [w, Math.round(area / w)];
}

export function parseBrief(text = '') {
  const t = ` ${String(text).toLowerCase().replace(/\s+/g, ' ')} `;
  const req = { attachedBaths: true, extras: [], notes: [] };

  let m;
  if ((m = t.match(/(\d+(?:\.\d+)?)\s*(?:x|×|\*|by)\s*(\d+(?:\.\d+)?)\s*(?:ft|feet|')?/))) {
    req.plot = { width: +m[1], depth: +m[2] };
    req.marla = Math.round((+m[1] * +m[2]) / 225);
  } else if ((m = t.match(/(\d+(?:\.\d+)?)\s*kanal/))) {
    req.marla = Math.round(+m[1] * 20);
  } else if ((m = t.match(new RegExp(`${NUM}\\s*marla`)))) {
    req.marla = num(m[1]);
  }
  if (!req.marla) {
    req.marla = 5;
    req.notes.push('No plot size given, so a 5 marla plot is assumed.');
  }
  if (!req.plot) {
    const [w, d] = plotFor(req.marla);
    req.plot = { width: w, depth: d };
  }

  if (/single|one storey|one story|1 storey|1 story|ground floor only|ek manzil/.test(t)) req.floors = 1;
  else if (/triple|three stor|3 stor|three floor|3 floor|g\s*\+\s*2|teen manzil/.test(t)) req.floors = 3;
  else if (/double|two stor|2 stor|two floor|2 floor|g\s*\+\s*1|do manzil|ground \+ first|ground and first/.test(t)) req.floors = 2;
  else req.floors = req.marla >= 7 ? 2 : 1;

  const per = t.match(new RegExp(`${NUM}\\s*(?:bed\\s?rooms?|beds?|kamr[ae]y?)\\s*(?:on\\s*)?(?:per|each|every|har)\\s*floor`));
  if (per) {
    req.bedroomsPerFloor = num(per[1]);
    req.bedrooms = req.bedroomsPerFloor * req.floors;
  } else if ((m = t.match(new RegExp(`${NUM}\\s*(?:bed\\s?rooms?|beds?\\b|br\\b|kamr[ae]y?|kamre)`)))) {
    req.bedrooms = num(m[1]);
  } else {
    req.bedrooms = Math.max(2, Math.min(9, Math.round(req.marla / 2) + req.floors - 1));
    req.notes.push(`No bedroom count given, so ${req.bedrooms} are assumed.`);
  }

  if (/no (?:car )?(?:porch|garage|parking)|without (?:car )?(?:porch|garage|parking)/.test(t)) req.porch = false;
  else if (/porch|garage|parking|\bcar\b/.test(t)) req.porch = true;
  if (/drawing|guest room|baithak/.test(t)) req.drawing = true;
  if (/without attached|no attached|shared bath|common bath/.test(t)) req.attachedBaths = false;

  const extras = [
    [/study|office/, 'study'], [/\bstore\b|store ?room/, 'store'], [/servant|maid|quarter/, 'servant'],
    [/dining/, 'dining'], [/laundry/, 'laundry'], [/lawn|garden/, 'open'],
  ];
  extras.forEach(([re, v]) => { if (re.test(t)) req.extras.push(v); });
  if (/basement|tehkhana|teh khana|تہ خانہ|بیسمنٹ/.test(t)) req.basement = true;
  if (/swimming|pool|تالاب|سوئمنگ/.test(t)) req.pool = true;

  if (/two famil|2 famil|joint famil|separate portion/.test(t)) req.notes.push('Two families: each floor gets its own lounge and kitchen where possible.');
  return req;
}

export function describeReq(req) {
  const bits = [`${req.marla} marla (${req.plot.width} × ${req.plot.depth} ft)`, `${req.floors} floor${req.floors > 1 ? 's' : ''}`, `${req.bedrooms} bedrooms`];
  if (req.bedroomsPerFloor) bits.push(`${req.bedroomsPerFloor} per floor`);
  if (req.attachedBaths) bits.push('attached baths');
  if (req.porch === true) bits.push('car porch');
  if (req.porch === false) bits.push('no porch');
  if (req.drawing) bits.push('drawing room');
  if (req.basement) bits.push('basement');
  if (req.pool) bits.push('swimming pool');
  return bits.concat(req.extras).join(' · ');
}
