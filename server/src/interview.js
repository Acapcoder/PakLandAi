// Interview agent: a guided intake, one question at a time, in English and Roman Urdu.
// Gemini drives the conversation and extracts structured answers from English, Urdu script or Roman Urdu.
// The knowledge base is retrieved on every turn so questions follow Pakistani practice for the building type.
import { askJson, aiEnabled } from './gemini.js';
import { parseBrief, plotFor } from '../../shared/brief.js';
import { programFor, isCommercial, detectAuthority, KB } from '../../shared/knowledge.js';
import { normType } from '../../shared/engine.js';
import { feasibility } from '../../shared/feasibility.js';
import { applyKnowledge } from './designer.js';

const FACADES = ['modern', 'spanish', 'brick', 'jaali', 'classic', 'glass', 'cad'];

// Which language the client is writing in: Urdu script, Roman Urdu or English. The agent replies in the same one.
const ROMAN = /\b(hai|hain|ka|ki|ke|ko|ka|mein|mai|main|mera|meri|mujhe|humein|aap|chahiye|chahta|chahti|banana|bana|banwana|ghar|makan|kamre|kamra|manzil|manzilen|doh|do|teen|char|eik|aik|ek|nahi|nahin|haan|han|jee|ji|theek|thik|acha|accha|karo|karein|kar|bhi|aur|wala|wali|kitna|kitne|kya|bas|sath|saath|deewar|darwaza|kanal|marla|bara|chota|naya)\b/gi;
export function detectLang(text = '') {
  const t = String(text);
  if (/[؀-ۿ]/.test(t)) return 'ur';
  const hits = (t.match(ROMAN) || []).filter((w) => !/^(marla|kanal|do)$/i.test(w)).length;
  return hits >= 1 ? 'roman' : 'en';
}
const LANG_RULE = {
  en: 'The client writes in ENGLISH. "question" in English; "question_ur" is the same question in Roman Urdu. Options in English.',
  roman: 'The client writes in ROMAN URDU. Reply in Roman Urdu: "question" in Roman Urdu (Latin letters, e.g. "Aap ka plot kis society mein hai?"); "question_ur" is a short English translation. Options in Roman Urdu (keep words like DHA, marla, sliding gate as people say them).',
  ur: 'The client writes in URDU SCRIPT. Reply in Urdu script: "question" in اردو (e.g. "آپ کا پلاٹ کس سوسائٹی میں ہے؟"); "question_ur" is a short English translation. Options in Urdu script (names like DHA may stay in Latin letters).',
};

const SYSTEM = `You are "Pakland Architect", a friendly senior architect in Pakistan running a client intake interview before designing a building.
Speak like a Pakistani architect: warm, short, practical. ALWAYS reply in the language the client is using (the LANGUAGE line in each prompt says which): "question" is in that language and "question_ur" carries a short translation as described there. If the client switches language, switch with them.
The client may answer in English, Urdu script (اردو) or Roman Urdu ("do manzil", "teen kamre", "10 marla DHA mein", "gate sliding chahiye"). Understand all of them.
Ask ONE question per turn, in a sensible order, skipping anything already known or clearly implied. Offer 2-6 short tappable "options" (English, may include Roman Urdu in brackets).
Topics to cover (adapt to the building type):
1. building type (house, or commercial/institutional: hospital, clinic, nursing school, school, gym, office, ...)
1b. HOUSE on 10 marla or more: ask whether they want a basement or a swimming pool (optional extras).
2. city and society / authority (DHA, Bahria Town, LDA, CDA, SBCA, other) and whether it is a corner plot
3. plot size: marla/kanal/sq yd or exact width x depth in feet
4. number of floors
5. HOUSE: bedrooms, attached baths, drawing room, car porch, extras (servant quarter, prayer room, study, store, lift, two families/portions)
   COMMERCIAL: the room programme. Use the PROGRAMME from the knowledge base as the starting point and ask the client to confirm or change counts (e.g. number of classrooms, wards, consult rooms, changing rooms, expected students/beds/members).
6. boundary wall and gate (wall height, gate type: sliding, swing, grille; guard room)
7. front elevation style: modern, spanish, brick, jaali, classic, glass (glass curtain wall suits commercial)
8. budget range in PKR (optional) and any special needs (elderly parents, wheelchair access, Vastu/qibla, solar)
Stop after about 7-9 questions, or earlier if the client says "bas", "enough", "generate", "design karo".
Always return JSON exactly in this shape:
{"done": false, "question": "...", "question_ur": "...", "options": ["..."], "allow_text": true, "field": "<topic key>",
 "collected": {"kind": "house"|"commercial", "building": "", "city": "", "society": "", "corner": false,
   "plot": {"marla": 0, "width": 0, "depth": 0}, "floors": 0,
   "bedrooms": 0, "attachedBaths": true, "drawing": true, "porch": true, "basement": false, "pool": false, "extras": [],
   "program": [{"type": "classroom", "name": "CLASSROOM", "count": 3}],
   "boundary": {"wall": true, "height": 7, "gate": "sliding", "guardRoom": false},
   "facade": "modern", "budget": "", "notes": ""},
 "summary": "<one line English summary of what you know so far>"}
Keep only fields you know in "collected" (merge with the previous collected object; never drop known values). Convert units: 1 kanal = 20 marla, 1 marla = 225 sq ft, 120 sq yd = 5 marla, 240 sq yd = 10 marla.
Programme "count" is the number of ROOMS, never beds, students or members: convert capacity to rooms (a ward holds 6-8 beds, so 20 beds = 3 wards; a classroom holds about 30-40 students; a gym floor about 25 members at a time). When the client accepts the recommended programme, copy every room of the knowledge-base PROGRAMME into "program".
Basement and swimming pool go ONLY in the "basement" / "pool" flags, never in "extras".
Programme room "type" must be one of: reception, waiting, office, classroom, lab, library, ward, icu, ot, consult, nurse, pharmacy, gym, changing, toilet, cafe, staff, store, lift.
ARCHITECT'S RULES: the prompt carries a FEASIBILITY CHECK computed from the bylaws and the plot. When it lists a NOT POSSIBLE item, do not just accept it: in your next "question" explain briefly and honestly why it cannot be built as asked (cite the rule in simple words), then ask the client to choose a fix, with the fixes as "options" (e.g. "3 manzil bana dein", "4 bedroom rakhein"). When the client picks a fix, update "collected" to match (e.g. set "pool": false, lower "bedrooms", raise "floors"). Mention a NOTE item once, in passing. Never promise something the check says is not possible, and do not set "done" while a NOT POSSIBLE item is unresolved unless the client insists (then say the design will drop it).
When done, set "done": true, "question" to a short closing line, and fill "summary".`;

// Fallback when Gemini is unavailable: a fixed order of topics. Labelled as such in the UI.
const FALLBACK = [
  { field: 'building', question: 'What are you building?', question_ur: 'Aap kya banana chahte hain?', options: ['House (ghar)', 'Hospital', 'Clinic', 'Nursing school', 'School', 'Gym', 'Office'] },
  { field: 'city', question: 'Which city and society is the plot in?', question_ur: 'Plot kis sheher aur society mein hai?', options: ['DHA Lahore', 'Bahria Town', 'LDA Lahore', 'Islamabad (CDA)', 'Karachi (SBCA)', 'Other'] },
  { field: 'plot', question: 'How big is the plot?', question_ur: 'Plot kitna bara hai?', options: ['5 marla', '7 marla', '10 marla', '1 kanal', '2 kanal', '40 x 80 ft'] },
  { field: 'floors', question: 'How many floors?', question_ur: 'Kitni manzilen?', options: ['Single storey (aik manzil)', 'Double storey (do manzil)', 'Three floors (teen manzil)'] },
  { field: 'rooms', question: 'How many bedrooms, and do you want attached baths?', question_ur: 'Kitne bedroom chahiye, aur attached bath?', options: ['3 bedrooms attached baths', '4 bedrooms attached baths', '5 bedrooms attached baths'], house: true },
  { field: 'extras', question: 'Anything else: drawing room, car porch, servant quarter, prayer room?', question_ur: 'Aur kuch: drawing room, car porch, servant quarter, namaz ka kamra?', options: ['Drawing room + car porch', 'Car porch only', 'Servant quarter', 'Prayer room', 'Basement', 'Swimming pool', 'No extras'], house: true },
  { field: 'program', question: 'Confirm the room programme (counts of main rooms).', question_ur: 'Kamron ki tadaad confirm karein.', options: ['Use recommended programme', 'Smaller version', 'Larger version'], commercial: true },
  { field: 'boundary', question: 'Boundary wall and gate?', question_ur: 'Boundary wall aur gate kaisa ho?', options: ['7 ft wall, sliding gate', '5 ft wall with grille, swing gate', 'Wall + guard room', 'No boundary wall'] },
  { field: 'facade', question: 'Which front elevation style do you like?', question_ur: 'Front elevation ka kaunsa style pasand hai?', options: ['Modern', 'Spanish', 'Brick', 'Jaali', 'Classic', 'Glass'] },
];

function fallbackParse(field, answer, c) {
  const a = String(answer || '');
  const t = a.toLowerCase();
  const pb = parseBrief(a);
  if (field === 'building') {
    if (isCommercial(a)) { c.kind = 'commercial'; c.building = programFor(a)?.params.building || a; } else { c.kind = 'house'; c.building = 'House'; }
  } else if (field === 'city') { c.society = a; c.city = a; }
  else if (field === 'plot') { const m = a.match(/(\d+)\s*[x×*]\s*(\d+)/); if (m) c.plot = { width: +m[1], depth: +m[2] }; else c.plot = { marla: pb.marla }; }
  else if (field === 'floors') c.floors = /three|teen|3/.test(t) ? 3 : /single|aik|ek|one|1/.test(t) ? 1 : pb.floors || 2;
  else if (field === 'rooms') { c.bedrooms = pb.bedrooms; c.attachedBaths = !/no attach|without/.test(t); }
  else if (field === 'extras') { c.drawing = /drawing/.test(t); c.porch = /porch/.test(t) || c.porch; c.extras = pb.extras; c.basement = !!pb.basement; c.pool = !!pb.pool; }
  else if (field === 'program') { const p = programFor(c.building)?.params.program || []; const k = /small/.test(t) ? 0.6 : /large/.test(t) ? 1.5 : 1; c.program = p.map((x) => ({ ...x, count: Math.max(1, Math.round(x.count * k)) })); }
  else if (field === 'boundary') c.boundary = { wall: !/no boundary/.test(t), height: /5 ft/.test(t) ? 5 : 7, gate: /swing/.test(t) ? 'swing' : 'sliding', guardRoom: /guard/.test(t) };
  else if (field === 'facade') c.facade = FACADES.find((f) => t.includes(f)) || 'modern';
  return c;
}

const URDU = {
  building: 'آپ کیا بنانا چاہتے ہیں؟', city: 'پلاٹ کس شہر اور سوسائٹی میں ہے؟', plot: 'پلاٹ کتنا بڑا ہے؟', floors: 'کتنی منزلیں؟',
  rooms: 'کتنے بیڈروم چاہئیں، اور کیا اٹیچ باتھ چاہیے؟', extras: 'اور کچھ: ڈرائنگ روم، کار پورچ، سرونٹ کوارٹر، نماز کا کمرہ؟',
  program: 'کمروں کی تعداد کی تصدیق کریں۔', boundary: 'باؤنڈری وال اور گیٹ کیسا ہو؟', facade: 'سامنے کی ایلیویشن کا کون سا انداز پسند ہے؟',
  done: 'شکریہ! خلاصہ دیکھ کر Generate دبائیں۔',
};
function inLang(q, lang, field) {
  if (lang === 'roman') return { ...q, question: q.question_ur, question_ur: q.question };
  if (lang === 'ur') return { ...q, question: URDU[field] || q.question, question_ur: q.question };
  return q;
}

function fallbackTurn(history, collected) {
  const c = { ...collected };
  const last = history[history.length - 1];
  if (last?.role === 'user' && last.field) fallbackParse(last.field, last.text, c);
  const lang = last?.role === 'user' ? detectLang(last.text) : 'en';
  const asked = new Set(history.filter((h) => h.role === 'assistant').map((h) => h.field));
  const next = FALLBACK.find((q) => !asked.has(q.field) && !(q.house && c.kind === 'commercial') && !(q.commercial && c.kind !== 'commercial'));
  if (!next) return { done: true, ...inLang({ question: 'Shukriya! I have what I need. Review the summary and press Generate.', question_ur: 'Shukriya! Summary dekh kar Generate dabayein.' }, lang, 'done'), options: [], allow_text: false, field: 'done', collected: c, summary: briefFrom(c), source: 'fallback', lang, feasibility: feasOf(c) };
  return { done: false, ...inLang(next, lang, next.field), allow_text: true, collected: c, summary: briefFrom(c), source: 'fallback', lang, feasibility: feasOf(c) };
}

// Feasibility of what is collected so far, as text for the prompt and items for the UI.
export function feasOf(c = {}) {
  if (!c.plot || !(c.plot.marla || c.plot.width)) return [];
  try { const b = buildReq(c); return feasibility(applyKnowledge(b.brief, b.req).req).items; } catch { return []; }
}
const feasText = (items) => items.length ? items.map((i) => `${i.level === 'block' ? 'NOT POSSIBLE' : 'NOTE'} (${i.rule}): ${i.msg} Fix: ${i.fix}`).join('\n') : 'Everything asked so far is possible.';

function kbContext(collected, lastAnswer) {
  const text = `${collected.building || ''} ${lastAnswer || ''}`;
  const prog = (collected.kind === 'commercial' || isCommercial(text)) ? programFor(text) : null;
  const auth = detectAuthority(`${collected.society || ''} ${collected.city || ''} ${lastAnswer || ''}`);
  const setbacks = KB.filter((e) => e.topic === 'setbacks' && e.authority === auth).map((e) => `${e.title}: ${e.text}`).slice(0, 2);
  return [
    prog ? `PROGRAMME from knowledge base (${prog.title}): ${prog.params.program.map((p) => `${p.count} x ${p.name} (${p.type})`).join(', ')}. ${prog.text}` : '',
    auth !== 'General' ? `AUTHORITY detected: ${auth}. ${setbacks.join(' ')}` : '',
  ].filter(Boolean).join('\n');
}

export async function interviewTurn(history = [], collected = {}) {
  history = history.slice(-30);
  if (!aiEnabled()) return fallbackTurn(history, collected);
  const last = history.filter((h) => h.role === 'user').pop()?.text || '';
  const transcript = history.map((h) => `${h.role === 'user' ? 'CLIENT' : 'ARCHITECT'}: ${h.text}`).join('\n');
  const lang = last ? detectLang(last) : 'en';
  const prompt = `LANGUAGE: ${LANG_RULE[lang]}\n\nKNOWLEDGE BASE CONTEXT:\n${kbContext(collected, last) || '(nothing specific yet)'}\n\nFEASIBILITY CHECK (architect's rules, computed from the plot and bylaws):\n${feasText(feasOf(collected))}\n\nCOLLECTED SO FAR:\n${JSON.stringify(collected)}\n\nINTERVIEW SO FAR:\n${transcript || '(start the interview: greet in one short line and ask the first question)'}\n\nQuestions asked so far: ${history.filter((h) => h.role === 'assistant').length}. Return the next turn as JSON.`;
  try {
    const r = await askJson(SYSTEM, prompt, { temperature: 0.5 });
    const c = merge(collected, r.collected || {});
    return { done: !!r.done, question: String(r.question || ''), question_ur: String(r.question_ur || ''), options: (r.options || []).slice(0, 6).map(String), allow_text: r.allow_text !== false, field: String(r.field || ''), collected: c, summary: r.summary || briefFrom(c), source: 'ai', lang, feasibility: feasOf(c) };
  } catch (e) {
    const out = fallbackTurn(history, collected);
    out.note = `AI unavailable (${String(e.message).slice(0, 60)}), using the fixed questionnaire.`;
    return out;
  }
}

function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && !v)) continue;
    if (Array.isArray(v)) { if (v.length) out[k] = v; continue; }
    out[k] = typeof v === 'object' ? merge(a[k] || {}, v) : v;
  }
  return out;
}

// English brief from the structured answers: used for retrieval, logs and the AI designer.
export function briefFrom(c = {}) {
  const plot = c.plot?.width && c.plot?.depth ? `${c.plot.width} x ${c.plot.depth} ft plot` : c.plot?.marla ? `${c.plot.marla} marla plot` : '';
  const where = [c.society, c.city].filter(Boolean).join(' ');
  if (c.kind === 'commercial') {
    const prog = (c.program || []).map((p) => `${p.count} ${p.name.toLowerCase()}`).join(', ');
    return `${c.building || 'Commercial building'}, ${c.floors || 2} floors, ${plot}${where ? ` in ${where}` : ''}${prog ? `. Programme: ${prog}` : ''}${c.notes ? `. ${c.notes}` : ''}`;
  }
  const bits = [plot, c.floors ? `${c.floors} storey house` : 'house', where && `in ${where}`, c.bedrooms && `${c.bedrooms} bedrooms${c.attachedBaths !== false ? ' with attached baths' : ''}`, c.drawing && 'drawing room', c.porch !== false && 'car porch', c.basement && 'basement', c.pool && 'swimming pool', ...(c.extras || []), c.notes];
  return bits.filter(Boolean).join(', ');
}

// Validated requirements from the interview. Every value comes from the client's answers or the knowledge base.
export function buildReq(c = {}) {
  const brief = briefFrom(c);
  const req = parseBrief(brief);
  if (c.plot?.width > 10 && c.plot?.depth > 10) { req.plot = { width: +c.plot.width, depth: +c.plot.depth }; req.marla = Math.round((req.plot.width * req.plot.depth) / 225); }
  else if (c.plot?.marla > 0) { req.marla = +c.plot.marla; const [w, d] = plotFor(req.marla); req.plot = { width: w, depth: d }; }
  if (c.floors) req.floors = Math.max(1, Math.min(4, +c.floors));
  if (c.bedrooms) { req.bedrooms = Math.max(1, Math.min(12, +c.bedrooms)); req.notes = (req.notes || []).filter((n) => !/bedroom/i.test(n)); }
  if (c.attachedBaths !== undefined) req.attachedBaths = !!c.attachedBaths;
  if (c.drawing !== undefined) req.drawing = !!c.drawing;
  if (c.porch !== undefined) req.porch = !!c.porch;
  if (Array.isArray(c.extras) && c.extras.length) { const all = [...new Set([...(req.extras || []), ...c.extras.map((x) => String(x).toLowerCase())])]; req.extras = all.filter((x) => !all.some((y) => y !== x && y.includes(x))); }
  const ex = (c.extras || []).join(' ');
  req.basement = c.basement !== undefined ? !!c.basement : !!req.basement || /basement|tehkhana/i.test(ex);
  req.pool = c.pool !== undefined ? !!c.pool : !!req.pool || /pool|swimming/i.test(ex);
  req.extras = (req.extras || []).filter((x) => !/pool|swimming|basement|tehkhana/i.test(x));
  req.kind = c.kind === 'commercial' || isCommercial(c.building || '') ? 'commercial' : 'house';
  if (req.kind === 'commercial') {
    const prog = programFor(`${c.building || ''} ${brief}`);
    req.building = c.building || prog?.params.building || 'Commercial building';
    const fromClient = (c.program || []).filter((p) => p && p.name).map((p) => ({ type: normType(p.type, p.name), name: String(p.name).toUpperCase().slice(0, 24), count: Math.max(1, Math.min(20, +p.count || 1)) }));
    // Capacity given as rooms by mistake (e.g. "20 beds" as 20 wards): convert to rooms.
    fromClient.forEach((p) => { const cap = { ward: 7, icu: 4 }[p.type]; if (cap && (p.count > 6 || /BED/.test(p.name))) { p.count = Math.max(1, Math.ceil(p.count / cap)); p.name = p.name.replace(/\s*BEDS?\b/, '').trim() || 'WARD'; } });
    // Rooms the knowledge-base programme needs (toilets, nurse station...) that the client did not mention.
    if (fromClient.length && prog) prog.params.program.forEach((k) => { if (!fromClient.some((p) => p.type === k.type)) fromClient.push({ ...k }); });
    req.program = fromClient.length ? fromClient : prog?.params.program || [];
    req.programSource = fromClient.length ? 'client' : prog ? prog.title : 'none';
    req.porch = false; req.bedrooms = 0; req.drawing = false; req.attachedBaths = false; req.notes = []; req.extras = [];
  }
  req.boundary = { wall: c.boundary?.wall !== false, height: +c.boundary?.height || 7, gate: c.boundary?.gate || 'sliding', guardRoom: !!c.boundary?.guardRoom };
  req.facade = FACADES.includes(String(c.facade || '').toLowerCase()) ? String(c.facade).toLowerCase() : req.kind === 'commercial' ? 'glass' : 'modern';
  req.city = c.city || ''; req.society = c.society || ''; req.corner = !!c.corner; req.budget = c.budget || '';
  return { req, brief: `${brief}${c.society || c.city ? '' : ''}` };
}
