// Orchestrator: Gemini writes layout scripts, the engine checks them, failures go back for repair.
import { evaluate, diff, stats, shared, autoFixDoors, MIN } from '../../shared/engine.js';
import { parseBrief, describeReq } from '../../shared/brief.js';
import { templateScript } from '../../shared/templates.js';
import { askJson, aiEnabled } from './gemini.js';
import { applyOps, quickOps, normalize, liftBasement } from '../../shared/ops.js';
import { retrieve } from '../../shared/knowledge.js';
import { feasibility } from '../../shared/feasibility.js';

// Knowledge agent: retrieves Pakistani rules and turns the setback rule into the buildable envelope.
export function applyKnowledge(brief, req) {
  if (req.site) return { req, kb: req.kb };
  const kb = retrieve(brief, req);
  const p = kb.setback.params;
  const site = { width: req.plot.width, depth: req.plot.depth, front: p.front, rear: p.rear, side: p.side, coverage: p.coverage, maxHeight: p.maxHeight, authority: kb.authority, rule: kb.setback.title };
  const out = { ...req, site, heights: { plinth: 2.5, storey: 11, parapet: 3.5, mumty: 9 }, plot: { width: req.plot.width - 2 * p.side, depth: req.plot.depth - p.front - p.rear }, kb: { authority: kb.authority, rules: kb.rules } };
  return { req: out, kb: out.kb };
}
const kbText = (req) => req.kb ? `PAKISTAN BUILDING KNOWLEDGE (retrieved for this brief; context, the client's words win):
${req.kb.rules.map((r, i) => `[${i + 1}] ${r.title} (${r.authority}): ${r.text}`).join('\n')}
Setbacks already applied: you design only the buildable envelope ${req.plot.width} x ${req.plot.depth} ft inside the ${req.site.width} x ${req.site.depth} ft plot (front ${req.site.front} ft, rear ${req.site.rear} ft, sides ${req.site.side} ft open).` : '';

const MAX_REPAIRS = 3;
const designModel = () => process.env.GEMINI_DESIGN_MODEL || 'gemini-2.5-flash';

const SYSTEM = `You are a senior architect in Pakistan (houses and commercial / institutional buildings) who designs by writing a layout script.
You never draw. A geometry engine builds the house from your script and checks it.

SCRIPT FORMAT (JSON only):
{
  "plot": {"width": <frontage ft>, "depth": <depth ft>},
  "floors": [
    {"name": "Ground floor", "rows": [
      {"depth": <ft>, "cols": [
        {"name": "CAR PORCH", "type": "porch", "width": <ft>, "door": "STREET"},
        {"name": "DRAWING ROOM", "type": "drawing", "width": <ft>, "door": "STREET"}
      ]}
    ]}
  ]
}
HOW THE ENGINE BUILDS IT
- Rows run from the street (front, row 1) to the back. Columns run left to right inside a row.
- Ground-floor row depths are scaled to fill the plot depth; every row's column widths are scaled to the plot width.
- Upper floors may be shorter than the plot (leave the back open) but never deeper.
- Each room has ONE "door": the exact NAME of the room it opens into on the same floor, or "STREET" (ground floor, front row only).
- types: porch, lobby, drawing, lounge, dining, bedroom, bath, kitchen, stair, corridor, study, store, servant, laundry, wash (rear wash area / yard, open to sky, needs a door), ots (open-to-sky shaft, no door), open (lawn, courtyard: no door needed), terrace.
- A column may be SPLIT front-to-back into sub-rooms instead of one room. This is how you fit a bath beside a bedroom without wasting the full row depth:
  {"width": 10, "split": [{"depth": 7, "name": "BATH 1", "type": "bath", "door": "BED ROOM 1"}, {"depth": 8, "name": "REAR YARD", "type": "wash", "door": "KITCHEN"}]}
  Sub-room depths are scaled to the row depth.
- Optional "furniture" list per room (the engine places it against walls, clear of door swings, and reports anything that does not fit):
  queen_bed, single_bed, wardrobe, side_table, dressing, sofa_3, sofa_2, armchair, coffee_table, tv_console, dining_6, dining_4, counter, fridge, wc, basin, shower, car, desk, bookshelf, washing_machine, prayer_mat. Leave it out for sensible defaults.
- Names are UPPERCASE and unique on each floor (BED ROOM 1, BATH 1 ...).

CHECKS YOUR SCRIPT MUST PASS
1. A door needs a shared wall of at least 3 ft between the two rooms (rooms in adjacent rows overlap in x; rooms side by side in one row always share a wall).
2. Every room must be reachable from the street (ground) or the stair (upper floors) walking only through porch, lobby, drawing, lounge, dining, corridor, open or terrace. Never through a bedroom, bath, kitchen or the stair. A bath may open into its bedroom (attached bath); a wash area or store may open from the kitchen; a balcony terrace may open from a bedroom.
3. Bedrooms, lounge, kitchen, drawing, dining and study need a window: they must touch the front edge, the back edge of their floor, or share 3 ft of wall with an open, terrace or porch room. Side walls are neighbours' walls: no windows there.
4. Minimums: bedroom 10 ft across and 110 sq ft; bath 4.5 ft and 30 sq ft; kitchen 7 ft and 56 sq ft; lounge 10 ft and 130 sq ft; drawing 10 ft; stair 6.5 ft wide and 12 ft long; car porch 9.5 ft wide and 16 ft long.
5. Every floor below another has a stair, and the stair sits at the same position on every floor. Upper rooms must stand on built rooms below (not on lawn or light wells).
6. Meet the client's counts exactly as listed.
BASEMENT (only when asked): NEVER put it in "floors" (floors[0] is always the ground floor at street level). Add a separate top-level "basement": {"rows": [...]} laid out like a floor (same plot width, no deeper than the plot). Its stair must sit exactly under the ground-floor stair; every basement room is reached from that stair through a corridor or lounge. Useful types: theatre (home theatre), parking, store, laundry, servant, gym. No windows needed (mechanical ventilation) except bedrooms, which need an ots or open sunken court beside them.
SWIMMING POOL (only when asked): a room of type "pool" in the back lawn row on the ground floor, at least 10 ft wide and 15 ft long, open to sky, no door needed; put an open POOL DECK beside it. Nothing may be built above it.
COMMERCIAL / INSTITUTIONAL buildings use these extra types: reception, waiting (both walkable like a lobby), office, classroom, lab, library, ward, icu, ot (operation theatre), consult, nurse, pharmacy, gym, changing, toilet, cafe, staff, lift. Minimum widths: classroom 14 ft and 280 sq ft, lab and library 12 ft, ward 11 ft, ot 14 ft, gym 15 ft and 350 sq ft, consult 9 ft, toilet 5 ft, office 8 ft, reception 8 ft. Upper floors are reached from the stair or the lift. Commercial furniture keys: student_desk, teacher_desk, whiteboard, lab_bench, hospital_bed, bedside_locker, ot_table, equipment, reception_desk, chair_row, office_desk, exam_couch, nurse_counter, shelf, treadmill, weight_rack, bench_press, locker, wc_cubicle, basin_counter, cafe_table, reading_table, plant.
On small plots, never add rooms the client did not ask for (a drawing room, dining or extra lounge is optional unless requested); bedroom count comes first.
Single-storey houses need no stair. An OTS shaft (4-6 ft) can light a middle room, kitchen or bath, and must stack on every floor.
7. Furniture must fit: a double bed needs about 11 ft of room plus a clear door swing; a car needs a porch at least 10 x 17 ft.
Return ONLY the JSON script.`;

const CONCEPTS = [
  { key: 'A', title: 'Refined baseline', idea: 'Start from the baseline script below, which already passes every check. Keep its structure and room counts, and improve it using the knowledge rules: better proportions, a dining corner or wash area if space allows, furniture lists for every room, and guest privacy. Change only what makes it better.' },
  { key: 'B', title: 'Spine corridor', idea: 'A corridor runs from the front lobby or lounge toward the back, with rooms opening off both sides; stair beside the corridor.' },
  { key: 'C', title: 'Courtyard', idea: 'An open courtyard in the middle of the plot brings light to the rooms around it; lounge and kitchen face the courtyard.' },
];

const describe = (req) => req.kind === 'commercial' ? `${req.building} · ${req.marla} marla (${req.plot.width} × ${req.plot.depth} ft) · ${req.floors} floors · ${(req.program || []).map((p) => `${p.count}× ${p.name}`).join(', ')}` : describeReq(req);
// Architect agent: Gemini proposes three concepts for this brief and these rules; the fixed list is only a fallback.
async function planConcepts(brief, req, progress) {
  try {
    const r = await askJson('You are the lead architect in Pakistan briefing three designers. Reply as JSON {"concepts":[{"title":"2-4 words","idea":"one or two sentences: the planning idea, where circulation, light and key rooms go"}]} with exactly 3 concepts. Concept 1 must refine the safe baseline layout (same structure, better proportions and furniture). Concepts 2 and 3 must be genuinely different strategies suited to THIS plot, building type, climate and the retrieved rules.',
      `${reqText(req)}
CLIENT'S OWN WORDS: "${brief}"
${kbText(req)}`, { temperature: 0.9 });
    const list = (r.concepts || []).slice(0, 3).filter((c) => c && c.title && c.idea);
    if (list.length === 3) {
      list[0].idea = `${CONCEPTS[0].idea} ${list[0].idea}`;
      return list.map((c, i) => ({ key: 'ABC'[i], title: String(c.title).slice(0, 40), idea: String(c.idea).slice(0, 400) }));
    }
  } catch (e) { progress(`[Architect] Concept planning failed (${String(e.message).slice(0, 60)}), using default concepts`); }
  return CONCEPTS;
}

const reqText = (req) => req.kind === 'commercial' ? `CLIENT REQUIREMENTS: ${req.building}.
Plot (buildable): width ${req.plot.width} ft, depth ${req.plot.depth} ft. Floors: ${req.floors}.
ROOM PROGRAMME (every item must appear, each as its own room of that type, names may get a number suffix): ${(req.program || []).map((p) => `${p.count} x ${p.name} (type ${p.type})`).join('; ')}.
COMMERCIAL RULES: no kitchen or bedrooms needed. Public circulation through reception, waiting and corridor types. Wide corridors (6-7 ft). Put reception at the street with door STREET. CRITICAL: NEVER stack two rows of rooms on the same side of a corridor (every room MUST directly touch the corridor row, and every consult/ward/classroom/office room MUST touch the front edge, back edge, or an OTS light well). If the programme cannot fit on 1 floor, expand to 2-3 floors and stack STAIR (and LIFT) in the same position on every floor. Ground floor: public-facing rooms (reception, waiting, OPD, pharmacy, lab, cafe). Upper floors: wards, nurse station, OT, ICU, classrooms, labs, gym floors.${req.boundary?.guardRoom ? ' Leave space for a guard room near the gate.' : ''}` : `CLIENT REQUIREMENTS: ${describeReq(req)}.
Plot: width ${req.plot.width} ft, depth ${req.plot.depth} ft. Floors: ${req.floors}. Bedrooms: ${req.bedrooms}${req.bedroomsPerFloor ? ` (${req.bedroomsPerFloor} on every floor)` : ''}.
${req.attachedBaths ? 'Every bedroom needs its own attached bath.' : ''} ${req.porch === true ? 'Include a car porch at the front.' : req.porch === false ? 'No car porch.' : ''} ${req.drawing ? 'Include a drawing room for guests near the entrance.' : ''}
${req.extras.length ? `Also include: ${req.extras.join(', ')}.` : ''} The ground floor needs a kitchen.${req.basement ? ' Include a BASEMENT (top-level "basement" key).' : ''}${req.pool ? ' Include a SWIMMING POOL (type pool) in the back lawn.' : ''}`;

const issueText = (r) => r.issues.map((i, n) => `${n + 1}. ${i.msg}`).join('\n');

// What the engine actually built: exact rectangles and who touches whom. Lets the model reason about adjacency.
function geometryText(result) {
  const L = result.layout;
  const f1 = (v) => Math.round(v * 10) / 10;
  return L.floors.map((f) => {
    const lines = f.rooms.map((r) => {
      const touch = f.rooms
        .filter((o) => o !== r)
        .map((o) => ({ o, s: shared(r, o) }))
        .filter((t) => t.s && t.s.len >= 1)
        .map((t) => `${t.o.name} ${f1(t.s.len)}ft`);
      const edges = [r.y < 0.05 && 'FRONT EDGE', Math.abs(r.y + r.h - f.depth) < 0.05 && 'BACK EDGE'].filter(Boolean);
      return `  ${r.name} (${r.type}) x ${f1(r.x)}-${f1(r.x + r.w)}, y ${f1(r.y)}-${f1(r.y + r.h)}; door→${r.door || 'none'}; touches: ${[...edges, ...touch].join(', ') || 'nothing'}`;
    });
    return `${f.name} (y=0 is the street):\n${lines.join('\n')}`;
  }).join('\n');
}

// Engine-side door repair; kept only if it lowers the problem count.
// Undersized rooms borrow width or depth from the roomiest neighbour (code, no AI).
function fixSizes(script, req) {
  let cur = normalize(script);
  let res = evaluate(cur, req);
  const fixes = [];
  for (const iss of res.issues.filter((i) => (/is only .* across/.test(i.msg) || /needs at least \d+ sq ft/.test(i.msg)) && i.room)) {
    const room = res.layout.floors[iss.floor]?.rooms.find((x) => x.name === iss.room);
    const min = MIN[room?.type];
    if (!room || !min) continue;
    let side = room.w <= room.h ? 'width' : 'depth';
    let by = 0;
    if (/is only .* across/.test(iss.msg)) {
      by = Math.ceil((min[0] - Math.min(room.w, room.h)) * 2) / 2;
    } else {
      const m = iss.msg.match(/needs at least (\d+) sq ft/);
      const targetArea = m ? +m[1] : min[1];
      const needW = Math.ceil((targetArea / Math.max(room.h, 8) - room.w) * 2) / 2;
      const needD = Math.ceil((targetArea / Math.max(room.w, 8) - room.h) * 2) / 2;
      if (needW > 0 && needW <= 8) { side = 'width'; by = needW; }
      else if (needD > 0 && needD <= 8) { side = 'depth'; by = needD; }
    }
    if (by <= 0) continue;
    try {
      const next = applyOps(cur, [{ op: 'resize', floor: iss.floor, room: iss.room, side, by }]).script;
      const r2 = evaluate(next, req);
      if (r2.issues.length < res.issues.length) { cur = next; res = r2; fixes.push(`${iss.room} +${by} ft`); }
    } catch {}
  }
  return { script: cur, result: res, fixes };
}

function settle(script, req, progress, tag) {
  let r = evaluate(script, req);
  if (r.pass) return { script, result: r };
  const sz = fixSizes(script, req);
  if (sz.fixes.length && sz.result.issues.length < r.issues.length) {
    progress(`[Engine] ${tag}: resized ${sz.fixes.join(', ')}, ${r.issues.length} → ${sz.result.issues.length} problem(s)`);
    script = sz.script;
    r = sz.result;
    if (r.pass) return { script, result: r };
  }
  const { script: fixed, fixes } = autoFixDoors(script, req);
  const r2 = evaluate(fixed, req);
  if (fixes.length && r2.issues.length < r.issues.length) {
    progress(`[Engine] ${tag}: re-pointed ${fixes.length} door(s), ${r.issues.length} → ${r2.issues.length} problem(s)`);
    return { script: fixed, result: r2 };
  }
  return { script, result: r };
}

function clean(script, req) {
  if (!script || !Array.isArray(script.floors)) throw new Error('Script has no floors');
  script.plot = { width: req.plot.width, depth: req.plot.depth };
  liftBasement(script);
  if (!req.basement) delete script.basement;
  return script;
}

async function designConcept(brief, req, concept, baseline, progress) {
  const prompt = `${reqText(req)}
CLIENT'S OWN WORDS: "${brief}"
${kbText(req)}
CONCEPT ${concept.key} (${concept.title}): ${concept.idea}
For reference, this baseline script passes every check. Design a better house in the spirit of the concept; you may reuse its patterns:
${JSON.stringify(baseline)}`;
  let script = clean(await askJson(SYSTEM, prompt, { temperature: 0.8, model: designModel() }), req);
  let result;
  ({ script, result } = settle(script, req, progress, `Concept ${concept.key}`));
  let best = { script, result };
  let rounds = 0;
  progress(`[Designer] Concept ${concept.key}: drafted, ${result.issues.length} problem(s) found by the engine`);
  while (!best.result.pass && rounds < MAX_REPAIRS) {
    rounds++;
    const fix = `${reqText(req)}
The engine rejected this script:
${JSON.stringify(best.script)}
WHAT THE ENGINE BUILT FROM IT:
${geometryText(best.result)}
PROBLEMS:
${issueText(best.result)}
Fix every problem. Remember: a door needs the two rooms to touch with at least 3 ft of shared wall, so move rooms next to the room they open into, or change the door target. Keep everything that works. Return the full corrected JSON script.`;
    try {
      script = clean(await askJson(SYSTEM, fix, { temperature: 0.3, model: designModel() }), req);
    } catch (e) {
      progress(`[Designer] Concept ${concept.key}: repair round ${rounds} failed (${e.message.slice(0, 60)})`);
      continue;
    }
    ({ script, result } = settle(script, req, progress, `Concept ${concept.key}`));
    if (result.issues.length <= best.result.issues.length) best = { script, result };
    progress(`[Engine] Concept ${concept.key}: repair round ${rounds}, ${best.result.issues.length} problem(s) left`);
  }
  return { script: best.script, result: best.result, rounds };
}

function pack(id, title, idea, source, script, result, rounds) {
  return { id, title, idea, source, script, rounds, pass: result.pass, checks: result.checks, issueCount: result.issues.length, stats: stats(result.layout) };
}

export async function review(script, req) {
  if (!aiEnabled()) return null;
  try {
    const r = await askJson(
      'You are a strict senior architect in Pakistan reviewing a building layout (house or commercial). Reply as JSON: {"score": 1-10, "strengths": [..2-3 short], "concerns": [..2-3 short], "suggestions": [..2-3 short edit requests the client could type, e.g. "make BED ROOM 2 two feet wider"]}.',
      `${reqText(req)}\n${kbText(req)}\nLAYOUT SCRIPT (rows run street to back):\n${JSON.stringify(script)}\n${req.kind === 'commercial' ? 'Judge public vs staff circulation, fire egress, accessibility, toilet provision, light and room proportions' : 'Judge privacy of guests vs family, kitchen size, light, circulation and room proportions'} against that knowledge. Also return "rules": [up to 3 short notes naming a retrieved rule the design follows or breaks].`,
      { temperature: 0.4 }
    );
    return { score: Math.max(1, Math.min(10, +r.score || 5)), strengths: r.strengths || [], concerns: r.concerns || [], suggestions: r.suggestions || [], rules: r.rules || [] };
  } catch {
    return null;
  }
}

export async function generate(brief, progress = () => {}, preset = null) {
  const parsed = preset || parseBrief(brief);
  progress(`[Brief] ${preset ? 'Interview answers' : 'Read'}: ${describe(parsed)}`);
  (parsed.notes || []).forEach((n) => progress(`[Brief] ${n}`));
  if (parsed.kind === 'commercial') progress(`[Knowledge] Programme from ${parsed.programSource || 'knowledge base'}: ${parsed.program.map((p) => `${p.count}× ${p.name}`).join(', ')}`);
  const { req, kb } = applyKnowledge(brief, parsed);
  // Feasibility agent: say plainly what cannot be done on this plot, adapt, and carry on.
  const feas = feasibility(req);
  feas.items.forEach((i) => {
    progress(`[Architect] ${i.level === 'block' ? 'Not possible' : 'Note'}: ${i.msg} ${i.fix}`);
    if (i.level === 'block' && i.key === 'pool') req.pool = false;
    if (i.level === 'block' && i.key === 'basement') req.basement = false;
    if (i.level === 'block' && i.key === 'porch') req.porch = false;
  });
  req.feasibility = feas.items;
  progress(`[Knowledge] ${kb.rules.length} rules retrieved for ${kb.authority === 'General' ? 'general Pakistani practice' : kb.authority}: ${kb.rules.slice(0, 3).map((r) => r.title).join('; ')}`);
  progress(`[Knowledge] Setbacks applied (${req.site.rule}): front ${req.site.front} ft, rear ${req.site.rear} ft, sides ${req.site.side} ft → buildable ${req.plot.width} × ${req.plot.depth} ft`);
  const candidates = [];
  const tplA = templateScript(req, 'A');
  if (req.kind === 'commercial' && tplA.floors.length > (req.floors || 1)) {
    progress(`[Architect] Programme needs ${tplA.floors.length} floors on this plot — expanded from ${req.floors || 1} to ${tplA.floors.length} floors so every room fits cleanly`);
    req.floors = tplA.floors.length;
  }

  if (aiEnabled()) {
    progress('[Architect] Planning three concepts for this brief and these rules');
    const concepts = await planConcepts(brief, req, progress);
    progress(`[Architect] Briefing 3 designers in parallel: ${concepts.map((c) => c.title).join(', ')}`);
    const runs = await Promise.allSettled(concepts.map((c) => designConcept(brief, req, c, tplA, progress)));
    runs.forEach((r, i) => {
      const c = concepts[i];
      if (r.status === 'fulfilled') candidates.push(pack(c.key, c.title, c.idea, 'ai', r.value.script, r.value.result, r.value.rounds));
      else progress(`[Designer] Concept ${c.key} failed: ${String(r.reason?.message || r.reason).slice(0, 120)}`);
    });
  } else progress('[Architect] No Gemini key: using code templates only');

  for (const v of ['A', 'B']) {
    const s = v === 'A' ? tplA : templateScript(req, 'B');
    const r = evaluate(s, req);
    candidates.push(pack(`T${v}`, v === 'A' ? 'Template, stair left' : 'Template, stair right', 'Generated by code without AI, as a safety net.', 'template', s, r, 0));
  }
  candidates.sort((a, b) => b.pass - a.pass || a.issueCount - b.issueCount || (a.source === 'ai' ? -1 : 1) - (b.source === 'ai' ? -1 : 1));
  const best = candidates[0];
  progress(`[Engine] Best design: ${best.title} (${best.pass ? 'passes every check' : `${best.issueCount} problem(s) left`})`);
  progress('[Reviewer] Gemini reviews the best design against the retrieved Pakistani rules');
  const rev = await review(best.script, req);
  return { req, candidates, bestId: best.id, review: rev };
}

const OPS_HELP = `Return JSON {"ops": [...], "note": "<one short sentence>"} using only these operations (floor 0 = ground; all sizes in feet; widths and depths below are real feet):
{"op":"resize","floor":0,"room":"BED ROOM 2","side":"width"|"depth","by":2,"take_from":"<optional room in the same row (width) or another row (depth)>"}
{"op":"set_door","floor":0,"room":"KITCHEN","door":"LOUNGE"}
{"op":"rename","floor":0,"room":"BED ROOM 3","name":"STUDY"}
{"op":"retype","floor":0,"room":"STUDY","type":"study"}
{"op":"add_room","floor":0,"next_to":"KITCHEN","side":"left"|"right","name":"STORE","type":"store","width":5,"door":"KITCHEN","take_from":"<optional room in that row that gives the width>"}
{"op":"remove_room","floor":0,"room":"DRAWING ROOM","give_to":"<room in the same row that takes the space>"}
{"op":"swap","floor":0,"a":"KITCHEN","b":"STAIR"}
{"op":"requirements","bedrooms":3}  (only when the client's request itself changes the bedroom count, e.g. turning a bedroom into a study)
Use the fewest operations. Room names must match exactly. Never rename or retype rooms the client did not mention.`;

async function aiOps(script, req, instruction, issues) {
  const r = await askJson(SYSTEM, `${reqText(req)}
CURRENT SCRIPT (real feet):
${JSON.stringify(script)}
WHAT THE ENGINE BUILT:
${geometryText(evaluate(script, req))}
${issues ? `The client's change "${instruction}" left these problems. Fix them without undoing the change:\n${issues}` : `CLIENT'S CHANGE REQUEST: "${instruction}"`}
${OPS_HELP}`, { temperature: 0.2, model: designModel() });
  return { ops: Array.isArray(r.ops) ? r.ops : [], note: r.note || '' };
}

export async function edit(script, req0, instruction) {
  let req = req0;
  const base = normalize(script);
  const before = evaluate(base, req);
  let ops = quickOps(instruction, base);
  let via = 'engine';
  let note = '';
  if (!ops) {
    if (!aiEnabled()) return { ok: false, refused: true, message: 'Only size edits like "make BED ROOM 2 two feet wider" work without a Gemini key.' };
    ({ ops, note } = await aiOps(base, req, instruction));
    via = 'ai';
  }
  if (!ops.length) return { ok: false, refused: true, message: note || 'Nothing to change for that request. Try naming the room, e.g. "make BED ROOM 2 two feet wider".' };
  const reqOp = ops.find((o) => o.op === 'requirements');
  if (reqOp && +reqOp.bedrooms > 0) req = { ...req, bedrooms: +reqOp.bedrooms, bedroomsPerFloor: undefined };
  let next, done;
  try {
    ({ script: next, done } = applyOps(base, ops));
  } catch (e) {
    return { ok: false, refused: true, message: `That change can't be made: ${e.message}` };
  }
  let r;
  ({ script: next, result: r } = settle(next, req, () => {}, 'Edit'));
  let rounds = 0;
  // One repair round of line edits if the change broke something that used to work.
  if (!r.pass && aiEnabled() && r.issues.length > before.issues.length) {
    rounds++;
    try {
      const fix = await aiOps(next, req, instruction, issueText(r));
      const fixed = applyOps(next, fix.ops);
      const s2 = settle(fixed.script, req, () => {}, 'Edit');
      if (s2.result.issues.length < r.issues.length) { next = s2.script; r = s2.result; done = done.concat(fixed.done); }
    } catch {}
  }
  const changes = diff(base, next);
  if (!r.pass && r.issues.length > before.issues.length) {
    return { ok: false, refused: true, message: 'That change would break the house, so it was not applied.', issues: r.issues.map((i) => i.msg), changes };
  }
  if (!changes.length) return { ok: false, refused: true, message: 'That request did not change the plan. Try naming the room, e.g. "make BED ROOM 2 two feet wider".' };
  return { ok: true, req: req !== req0 ? req : undefined, script: next, pass: r.pass, checks: r.checks, issueCount: r.issues.length, stats: stats(r.layout), changes, ops: done, via, note, rounds };
}
