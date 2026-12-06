// Pakistan residential design knowledge base (written for Naqsha AI).
// Figures are typical practice in each authority; always confirm the current bylaw with the authority before approval.
// Setback entries carry machine-readable params that shape the buildable envelope.

export const KB = [
  // ---------- setbacks / envelope ----------
  { id: 'gen-setback-small', topic: 'setbacks', authority: 'General', title: 'Small plots (3 to 5 marla): front open space, attached sides', applies: [0, 5],
    params: { front: 5, rear: 0, side: 0, coverage: 0.8, maxHeight: 38 },
    text: 'Plots up to 5 marla are usually row houses attached on both sides. Keep about 5 ft open at the front (building line) for the gate, meter and a porch apron. No side setbacks. Rear open space is often waived; light comes from the front, back and an open-to-sky shaft (OTS). Ground coverage around 80%. Height up to about 38 ft (ground + 2 with mumty).' },
  { id: 'gen-setback-medium', topic: 'setbacks', authority: 'General', title: 'Medium plots (6 to 9 marla): front and rear open space', applies: [6, 9],
    params: { front: 7, rear: 3, side: 0, coverage: 0.75, maxHeight: 38 },
    text: 'For 6 to 9 marla plots keep about 7 ft at the front and 3 ft at the rear. Sides stay attached. Coverage around 75%. Two storeys plus mumty is the common envelope.' },
  { id: 'gen-setback-10', topic: 'setbacks', authority: 'General', title: '10 marla plots: 10 ft front, 5 ft rear', applies: [10, 19],
    params: { front: 10, rear: 5, side: 0, coverage: 0.7, maxHeight: 38 },
    text: '10 marla houses (about 35 x 65 ft) usually keep 10 ft in front for a lawn and driveway and 5 ft at the rear for ventilation and a service lane. Sides are attached. Coverage around 70%. Ground + 1 with mumty is standard; a second floor is allowed in many societies within the height cap.' },
  { id: 'gen-setback-kanal', topic: 'setbacks', authority: 'General', title: '1 kanal and above: front, rear and side open spaces', applies: [20, 200],
    params: { front: 15, rear: 7, side: 5, coverage: 0.6, maxHeight: 38 },
    text: '1 kanal plots (about 50 x 90 ft) keep around 15 ft at the front, 7 ft at the rear and 5 ft on each side. Coverage around 60%. Side open spaces allow windows on side walls.' },
  { id: 'lda-small', topic: 'setbacks', authority: 'LDA', city: 'lahore', title: 'LDA Lahore: under 10 marla', applies: [0, 9],
    params: { front: 5, rear: 5, side: 0, coverage: 0.8, maxHeight: 38 },
    text: 'Under LDA zoning regulations, small residential plots keep a front building line of about 5 ft and around 5 ft at the rear, with no side setbacks. Coverage up to about 80%, height up to about 38 ft.' },
  { id: 'lda-10', topic: 'setbacks', authority: 'LDA', city: 'lahore', title: 'LDA Lahore: 10 marla to under 1 kanal', applies: [10, 19],
    params: { front: 10, rear: 5, side: 0, coverage: 0.7, maxHeight: 38 },
    text: 'LDA 10 marla plots typically keep 10 ft front and 5 ft rear open space, sides attached, coverage about 70%.' },
  { id: 'dha-lahore', topic: 'setbacks', authority: 'DHA', city: 'lahore', title: 'DHA: front lawn, rear space, porch rules', applies: [5, 40],
    params: { front: 10, rear: 5, side: 0, coverage: 0.7, maxHeight: 38 },
    text: 'DHA residential bylaws keep a landscaped front open space and a rear open space; the car porch may stand in front of the building line but must stay open on three sides with nothing enclosed above it on the ground floor. Boundary wall around 7 ft at the sides and rear, lower and partly open at the front.' },
  { id: 'bahria', topic: 'setbacks', authority: 'Bahria Town', city: 'bahria', title: 'Bahria Town: setbacks and elevation approval', applies: [5, 40],
    params: { front: 7, rear: 3, side: 0, coverage: 0.75, maxHeight: 38 },
    text: 'Bahria Town keeps a front open space (about 7 ft on small plots, more on larger ones) and a small rear space. Front elevation colours and materials need approval. Ramps and boundary walls follow the society standard.' },
  { id: 'cda', topic: 'setbacks', authority: 'CDA', city: 'islamabad', title: 'CDA Islamabad: open spaces and mumty cap', applies: [0, 40],
    params: { front: 10, rear: 6, side: 0, coverage: 0.65, maxHeight: 38 },
    text: 'CDA Islamabad sectors keep larger front and rear open spaces than Punjab societies (about 10 ft front and 6 ft rear on 25x50 to 35x70 plots). The mumty (stair head room on the roof) must stay small, roughly the stair width plus landing.' },
  { id: 'sbca', topic: 'setbacks', authority: 'SBCA', city: 'karachi', title: 'SBCA Karachi: 120 and 240 sq yd plots', applies: [0, 40],
    params: { front: 5, rear: 5, side: 0, coverage: 0.75, maxHeight: 38 },
    text: 'Karachi plots are measured in square yards (120 sq yd is about 5 marla, 240 sq yd about 10 marla). Keep about 5 ft front and 5 ft rear compulsory open space; corner plots keep side space on the road side. Plan for sea breeze from the south-west.' },

  // ---------- heights ----------
  { id: 'heights', topic: 'heights', authority: 'General', title: 'Plinth, storey height, parapet and mumty', applies: [0, 200],
    params: { plinth: 2.5, storey: 11, slab: 1, parapet: 3.5, mumty: 9 },
    text: 'Ground floor finished level sits about 2 ft 6 in above the road (plinth) to keep out rainwater. Floor-to-floor height is about 11 ft (10 ft clear plus slab). Roof parapet about 3 ft 6 in for safety. The stair continues to a mumty on the roof, about 9 ft high, which also holds the water tank above.' },
  { id: 'water-tank', topic: 'services', authority: 'General', title: 'Overhead water tank and underground tank', applies: [0, 200],
    text: 'Pakistani houses use an underground water tank near the front (for municipal supply) and an overhead tank on the mumty roof for gravity pressure. Keep the bore and underground tank away from the septic or sewer line.' },

  // ---------- planning guidance ----------
  { id: 'privacy-zoning', topic: 'planning', authority: 'General', title: 'Privacy zoning: guests at the front, family behind', applies: [0, 200],
    text: 'Place the drawing room (baithak) at the front with its own entrance from the porch, so guests never pass through family areas. The TV lounge and bedrooms sit deeper in the plan. The kitchen should not open directly to the drawing room, and bedroom doors should not face the main entrance.' },
  { id: 'kitchen', topic: 'planning', authority: 'General', title: 'Kitchen: outside wall, dirty kitchen, plumbing stack', applies: [0, 200],
    text: 'Pakistani cooking is heavy on frying and tadka, so the kitchen needs an outside wall or an open-to-sky shaft for an exhaust fan. Larger houses add a dirty kitchen or wash area at the back. Stack kitchens and baths vertically between floors to share plumbing.' },
  { id: 'stairs', topic: 'planning', authority: 'General', title: 'Staircase: internal for family, independent for rental portion', applies: [0, 200],
    text: 'A family house keeps the stair inside, opening from the lounge or a lobby. When the upper floor is a separate portion for another family or a tenant, give the stair its own entrance from the porch or front. A dog-leg stair needs about 7 ft x 14 ft. The stair sits at the same position on every floor and ends in the mumty.' },
  { id: 'ots', topic: 'light', authority: 'General', title: 'Open-to-sky shaft (OTS) for light and air', applies: [0, 12],
    text: 'Row houses with attached side walls cannot have side windows. A small open-to-sky shaft (about 4 x 5 ft or larger) in the middle of the plan lights the kitchen, baths and lounge, and lets hot air escape. Stack the OTS on every floor.' },
  { id: 'small-plots', topic: 'planning', authority: 'General', title: 'Dense planning on 3 to 5 marla plots', applies: [0, 6],
    text: 'On 5 marla and smaller, skip the separate drawing room unless asked, merge lounge and dining, keep baths about 5 x 7 ft and stacked, and place bedrooms at the front and back walls for windows. Use the car porch as the entrance lobby. A third storey is common for large families.' },
  { id: 'room-sizes', topic: 'rooms', authority: 'General', title: 'Practical room sizes', applies: [0, 200],
    text: 'Master bedroom about 14 x 16 ft, other bedrooms 12 x 12 ft minimum (10 ft minimum width), attached bath 5 x 7 ft to 6 x 8 ft, kitchen 8 x 10 ft minimum, drawing room 12 x 16 ft, TV lounge 12 x 14 ft, car porch 10 x 18 ft for one car, stair 7 x 14 ft.' },
  { id: 'car-porch', topic: 'rooms', authority: 'General', title: 'Car porch and gate', applies: [5, 200],
    text: 'A single-car porch needs about 10 ft width and 18 ft depth, with a sliding or swing gate on the boundary. Rooms above the porch on the first floor are common and give the house a deep shaded front.' },
  { id: 'wash-area', topic: 'services', authority: 'General', title: 'Wash area and laundry', applies: [0, 200],
    text: 'Provide a small open or semi-open wash area at the back or on the roof for the washing machine and drying clothes, close to the kitchen.' },
  { id: 'servant', topic: 'rooms', authority: 'General', title: 'Servant quarter', applies: [10, 200],
    text: 'Houses of 10 marla and above often include a servant quarter with its own small bath, near the back or on the roof, reachable without passing through family rooms.' },
  { id: 'prayer', topic: 'rooms', authority: 'General', title: 'Prayer space and qibla', applies: [0, 200],
    text: 'Families often want a quiet corner or small room for prayer. In Pakistan the qibla is toward the west (slightly south of west), so a west-facing wall without a toilet behind it is preferred.' },
  { id: 'two-families', topic: 'planning', authority: 'General', title: 'Two families in one house', applies: [5, 200],
    text: 'When two families share a house, give each floor its own lounge, kitchen and bedrooms with attached baths, and consider an independent stair from the front so each portion has its own entrance.' },

  // ---------- climate ----------
  { id: 'climate-hot', topic: 'climate', authority: 'General', city: 'lahore multan faisalabad punjab', title: 'Hot-dry plains (Lahore, Multan, Faisalabad)', applies: [0, 200],
    text: 'Summers reach 45 C. Keep west walls solid or shaded, use deep porches and projections over windows, cross-ventilate through an OTS, insulate the roof and paint it light.' },
  { id: 'climate-coastal', topic: 'climate', authority: 'General', city: 'karachi', title: 'Coastal humid (Karachi)', applies: [0, 200],
    text: 'Open the house to the south-west sea breeze, use large openings and cross ventilation, and protect steel and finishes from salt and damp.' },
  { id: 'climate-cold', topic: 'climate', authority: 'General', city: 'islamabad rawalpindi quetta abbottabad', title: 'Cold and hill regions (Islamabad, Quetta, Abbottabad)', applies: [0, 200],
    text: 'Face living rooms south for winter sun, keep windows smaller on the north, and plan for heating and seismic detailing.' },

  // ---------- safety ----------
  { id: 'seismic', topic: 'structure', authority: 'BCP 2021', title: 'Seismic design (Building Code of Pakistan)', applies: [0, 200],
    text: 'Most of northern Pakistan is in seismic zone 2B to 4. Use a regular column grid, RCC frame with confined masonry, continuous beams over openings, and avoid large cantilevers on small plots. Stack walls and columns between floors.' },
  { id: 'fire', topic: 'structure', authority: 'BCP 2021', title: 'Fire safety and escape', applies: [0, 200],
    text: 'Keep the stair free of storage, give each floor a second way out (balcony or roof) where possible, and keep gas meters and cylinders in ventilated open areas.' },

  // ---------- commercial programmes (params.program drives the layout) ----------
  { id: 'prog-nursing', topic: 'program', authority: 'PNMC', kind: 'commercial', keys: 'nursing school college institute pnc pnmc midwifery lhv bsn nurse training', title: 'Nursing school / college (PNMC guidance)', applies: [0, 2000],
    params: { building: 'Nursing school', program: [
      { type: 'reception', name: 'RECEPTION', count: 1 }, { type: 'office', name: 'PRINCIPAL OFFICE', count: 1 }, { type: 'office', name: 'ADMIN OFFICE', count: 1 },
      { type: 'staff', name: 'FACULTY ROOM', count: 1 }, { type: 'classroom', name: 'CLASSROOM', count: 3 }, { type: 'lab', name: 'SKILLS LAB', count: 1 },
      { type: 'lab', name: 'DEMO ROOM', count: 1 }, { type: 'library', name: 'LIBRARY', count: 1 }, { type: 'toilet', name: 'TOILETS', count: 2 } ] },
    text: 'The Pakistan Nursing and Midwifery Council (PNMC) expects a nursing school to have lecture rooms (about 12 to 15 sq ft per student), a nursing skills lab and a demonstration room with hospital beds and manikins, a library with reading space, a principal office, faculty room, admin office, and separate male and female toilets. An affiliated teaching hospital is required for clinical training. Figures are typical; confirm with PNMC before applying.' },
  { id: 'prog-hospital', topic: 'program', authority: 'PHC / BCP', kind: 'commercial', keys: 'hospital clinic medical centre center opd ward emergency surgery healthcare maternity', title: 'Small hospital / medical centre (Punjab Healthcare Commission standards)', applies: [0, 2000],
    params: { building: 'Hospital', program: [
      { type: 'reception', name: 'RECEPTION', count: 1 }, { type: 'waiting', name: 'WAITING', count: 1 }, { type: 'consult', name: 'OPD CONSULT', count: 3 },
      { type: 'pharmacy', name: 'PHARMACY', count: 1 }, { type: 'lab', name: 'DIAGNOSTIC LAB', count: 1 }, { type: 'ward', name: 'GENERAL WARD', count: 2 },
      { type: 'nurse', name: 'NURSE STATION', count: 1 }, { type: 'ot', name: 'OPERATION THEATRE', count: 1 }, { type: 'icu', name: 'ICU', count: 1 }, { type: 'toilet', name: 'TOILETS', count: 2 } ] },
    text: 'Healthcare commission minimum service delivery standards: keep OPD (reception, waiting, consult rooms, pharmacy, lab) on the ground floor near the entrance; wards, OT and ICU on upper floors reached by stair and a bed lift. Ward beds about 8 ft centre to centre with 3 ft between beds, roughly 80 sq ft per bed. Nurse station must see the ward doors. OT needs a clean corridor, scrub and recovery space. Figures are typical; confirm with the provincial healthcare commission.' },
  { id: 'prog-clinic', topic: 'program', authority: 'PHC', kind: 'commercial', keys: 'clinic dental polyclinic dispensary doctor practice lab collection', title: 'Clinic / polyclinic', applies: [0, 2000],
    params: { building: 'Clinic', program: [
      { type: 'reception', name: 'RECEPTION', count: 1 }, { type: 'waiting', name: 'WAITING', count: 1 }, { type: 'consult', name: 'CONSULT ROOM', count: 3 },
      { type: 'pharmacy', name: 'PHARMACY', count: 1 }, { type: 'lab', name: 'SAMPLE LAB', count: 1 }, { type: 'toilet', name: 'TOILETS', count: 1 } ] },
    text: 'A clinic needs a visible reception, a waiting hall (about 10 sq ft per seat), consult rooms with an examination couch (min about 9 x 10 ft), a dispensary or pharmacy and a sample collection room. Patient toilets should be near the waiting area and accessible.' },
  { id: 'prog-gym', topic: 'program', authority: 'General', kind: 'commercial', keys: 'gym fitness health club crossfit workout studio aerobics yoga sports', title: 'Gym / fitness centre', applies: [0, 2000],
    params: { building: 'Gym', program: [
      { type: 'reception', name: 'RECEPTION', count: 1 }, { type: 'gym', name: 'GYM FLOOR', count: 2 }, { type: 'gym', name: 'CARDIO ZONE', count: 1 },
      { type: 'changing', name: 'MALE CHANGING', count: 1 }, { type: 'changing', name: 'FEMALE CHANGING', count: 1 }, { type: 'toilet', name: 'TOILETS', count: 1 },
      { type: 'office', name: 'TRAINER OFFICE', count: 1 }, { type: 'cafe', name: 'JUICE BAR', count: 1 } ] },
    text: 'Gyms in Pakistan usually separate male and female timings or floors. Allow about 50 sq ft per user on the training floor, a cardio zone with treadmills facing windows, a free-weights zone with rubber flooring and a structural slab rated for 5 kN/m2, separate male and female changing rooms with lockers and showers, and strong ventilation (6 to 8 air changes per hour).' },
  { id: 'prog-school', topic: 'program', authority: 'PEIRA / BCP', kind: 'commercial', keys: 'school academy college tuition coaching education campus montessori', title: 'School / academy', applies: [0, 2000],
    params: { building: 'School', program: [
      { type: 'reception', name: 'RECEPTION', count: 1 }, { type: 'office', name: 'PRINCIPAL OFFICE', count: 1 }, { type: 'staff', name: 'STAFF ROOM', count: 1 },
      { type: 'classroom', name: 'CLASSROOM', count: 6 }, { type: 'lab', name: 'SCIENCE LAB', count: 1 }, { type: 'lab', name: 'COMPUTER LAB', count: 1 },
      { type: 'library', name: 'LIBRARY', count: 1 }, { type: 'toilet', name: 'TOILETS', count: 2 } ] },
    text: 'Private school regulators (PEIRA in Islamabad, PSRA/Punjab registration) expect classrooms of about 12 to 15 sq ft per student with daylight from the left side of the desks, a science lab, computer lab, library, staff room, principal office and separate toilets for boys and girls (about 1 WC per 40 students). Keep a play area or open court.' },
  { id: 'prog-office', topic: 'program', authority: 'General', kind: 'commercial', keys: 'office corporate software house call centre center coworking workspace bank agency', title: 'Office / software house', applies: [0, 2000],
    params: { building: 'Office', program: [
      { type: 'reception', name: 'RECEPTION', count: 1 }, { type: 'office', name: 'OPEN WORKSPACE', count: 2 }, { type: 'office', name: 'MANAGER CABIN', count: 2 },
      { type: 'classroom', name: 'MEETING ROOM', count: 1 }, { type: 'cafe', name: 'PANTRY', count: 1 }, { type: 'toilet', name: 'TOILETS', count: 2 } ] },
    text: 'Offices need about 60 to 80 sq ft per workstation in open areas, cabins of 100 to 120 sq ft, a meeting room, a pantry, server/UPS space and toilets (about 1 WC per 25 staff, separate for women). Plan for generator and UPS loads given load shedding.' },

  // ---------- features with limits (params drive the feasibility check) ----------
  { id: 'feat-pool', topic: 'feature', authority: 'General', title: 'Swimming pool in a house', applies: [0, 2000],
    params: { feature: 'pool', minMarla: 10, minOpenDepth: 12, minWidth: 10 },
    text: 'A private pool needs an open back lawn of about 12 ft depth and 10 ft width after setbacks, a 3 ft deck around it, a pump room and a 5 ft gap from the neighbour’s wall. In practice this means 10 marla and above (most often 1 kanal). On smaller plots a rooftop plunge pool needs a separate structural design.' },
  { id: 'feat-basement', topic: 'feature', authority: 'General', title: 'Basement rules', applies: [0, 2000],
    params: { feature: 'basement', minMarla: 10, depth: 10 },
    text: 'Most societies (DHA, Bahria Town, LDA, CDA) allow a basement within the building line on plots of 10 marla and above; small attached plots are refused because digging undermines the neighbours’ foundations. A basement needs retaining walls, waterproofing (tanking), a sump pump, mechanical ventilation and a stair under the main stair. Bedrooms there need a sunken court for light.' },
  { id: 'feat-capacity', topic: 'feature', authority: 'General', title: 'How many rooms a plot can hold', applies: [0, 2000],
    params: { feature: 'capacity', bedroomWithBath: 175, drawing: 150, common: 450, efficiency: 0.65, circulation: 1.35 },
    text: 'A bedroom with its attached bath takes about 175 sq ft including walls; lounge, kitchen and stair take about 450 sq ft on the ground floor; a drawing room about 150 sq ft. Commercial programmes need about 35% extra for corridors, walls and stairs.' },

  // ---------- commercial rules ----------
  { id: 'com-egress', topic: 'safety', authority: 'BCP 2021', kind: 'commercial', title: 'Fire egress for public buildings', applies: [0, 2000],
    text: 'Building Code of Pakistan fire provisions: public buildings need at least two exits from each floor, exit corridors at least 5 ft wide in hospitals and schools (4 ft elsewhere), stairs at least 4 ft wide, doors swinging in the direction of escape, and travel distance to a stair within about 100 ft. Hospitals need bed-sized stairs or a bed lift.' },
  { id: 'com-access', topic: 'accessibility', authority: 'BCP 2021', kind: 'commercial', title: 'Accessibility: ramps, lifts and accessible toilets', applies: [0, 2000],
    text: 'Public buildings need a ramp at the entrance with a slope of 1:12 or flatter, a lift where there is more than one floor in hospitals, and at least one accessible toilet (about 5 x 7 ft) with grab bars on each floor.' },
  { id: 'com-toilets', topic: 'services', authority: 'General', kind: 'commercial', title: 'Toilet ratios and separation', applies: [0, 2000],
    text: 'Provide separate male and female toilets. Typical ratios: schools 1 WC per 40 students, offices 1 per 25 staff, gyms 1 per 30 users, plus wudu space and basins. Keep toilets stacked between floors for plumbing.' },
  { id: 'com-parking', topic: 'planning', authority: 'LDA / CDA', kind: 'commercial', title: 'Commercial parking and setbacks', applies: [0, 2000],
    text: 'Commercial and institutional buildings typically need parking of about one car per 1000 sq ft of floor area (more for hospitals), a front setback for drop-off, and a larger front open space than houses. Many societies require a basement or dedicated parking for schools and hospitals.' },
];

// ---------- retrieval ----------
const STOP = new Set('a an the and or of to in on for with is are be at by from as it this that ft about into each per'.split(' '));
const tok = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

const DOCS = KB.map((e) => ({ e, toks: tok(`${e.title} ${e.title} ${e.topic} ${e.authority} ${e.city || ''} ${e.text}`) }));
const DF = new Map();
DOCS.forEach((d) => new Set(d.toks).forEach((t) => DF.set(t, (DF.get(t) || 0) + 1)));
const AVG = DOCS.reduce((s, d) => s + d.toks.length, 0) / DOCS.length;

function bm25(query, d) {
  const q = tok(query);
  let s = 0;
  for (const t of new Set(q)) {
    const f = d.toks.filter((x) => x === t).length;
    if (!f) continue;
    const idf = Math.log(1 + (DOCS.length - DF.get(t) + 0.5) / (DF.get(t) + 0.5));
    s += (idf * f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (d.toks.length / AVG)));
  }
  return s;
}

const AUTH = [
  [/\bdha\b|defence|defense/, 'DHA'], [/bahria/, 'Bahria Town'], [/\blda\b/, 'LDA'],
  [/\bcda\b|islamabad/, 'CDA'], [/\bsbca\b|karachi/, 'SBCA'], [/lahore/, 'LDA'],
];
export function detectAuthority(brief = '') {
  const t = brief.toLowerCase();
  for (const [re, a] of AUTH) if (re.test(t)) return a;
  return 'General';
}

const inRange = (e, marla) => !e.applies || (marla >= e.applies[0] && marla <= e.applies[1]);

// The setback rule that shapes the buildable envelope.
export function setbackRule(req, authority) {
  const pool = KB.filter((e) => e.topic === 'setbacks' && inRange(e, req.marla));
  return pool.find((e) => e.authority === authority) || pool.find((e) => e.authority === 'General') || KB[0];
}
export const heightRule = () => KB.find((e) => e.id === 'heights');

// Commercial building detection and programme retrieval (BM25 over programme entries).
const COMMERCIAL_WORDS = /hospital|clinic|school|college|academy|nursing|gym|fitness|office|software house|plaza|commercial|institute|medical|madrasa|coaching|tuition|ہسپتال|اسکول|سکول|دفتر|کلینک|جم/i;
export const isCommercial = (text = '') => COMMERCIAL_WORDS.test(text);
export function programFor(text = '') {
  const progs = DOCS.filter((d) => d.e.topic === 'program');
  const q = String(text).toLowerCase();
  const scored = progs.map((d) => ({ e: d.e, s: bm25(text, d) + d.e.keys.split(' ').filter((k) => q.includes(k)).length * 4 })).sort((a, b) => b.s - a.s);
  return scored[0]?.s > 0 ? scored[0].e : null;
}

// Top-k rules for a brief: authority and plot size filter, then BM25 on the brief plus the needs it implies.
export function retrieve(brief, req, k = 8) {
  const authority = detectAuthority(brief);
  const setback = setbackRule(req, authority);
  if (req.kind === 'commercial') {
    const q = `${brief} ${req.building || ''} egress accessibility toilets parking stair seismic`;
    const scored = DOCS.filter((d) => d.e.topic !== 'setbacks' && (d.e.kind === 'commercial' || /structure|climate|heights/.test(d.e.topic)))
      .map((d) => ({ e: d.e, s: bm25(q, d) + (d.e.kind === 'commercial' ? 2 : 0) })).sort((a, b) => b.s - a.s);
    const picked = [setback, heightRule(), ...scored.map((x) => x.e).filter((e) => e.id !== 'heights')].slice(0, k);
    return { authority, setback, rules: picked.map(({ id, title, authority: a, topic, text }) => ({ id, title, authority: a, topic, text })) };
  }
  const needs = [
    brief,
    req.floors > 1 ? 'stair storey mumty height' : '',
    req.drawing ? 'drawing room guests privacy' : 'privacy family',
    req.marla <= 6 ? 'small plots dense ots light' : '',
    req.porch ? 'car porch gate' : '',
    'kitchen room sizes',
    /two famil|portion|rent/i.test(brief) ? 'two families independent stair portion' : '',
  ].join(' ');
  const scored = DOCS.filter((d) => inRange(d.e, req.marla) && d.e.topic !== 'setbacks')
    .map((d) => ({ e: d.e, s: bm25(needs, d) + (d.e.city && new RegExp(d.e.city.split(' ').join('|')).test(brief.toLowerCase()) ? 3 : 0) }))
    .sort((a, b) => b.s - a.s);
  const picked = [setback, heightRule(), ...scored.map((x) => x.e).filter((e) => e.id !== 'heights')].slice(0, k);
  return { authority, setback, rules: picked.map(({ id, title, authority: a, topic, text }) => ({ id, title, authority: a, topic, text })) };
}
