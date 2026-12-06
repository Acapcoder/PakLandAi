import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env') });
dotenv.config({ path: path.resolve(here, '../.env') });

const { default: express } = await import('express');
const { default: cors } = await import('cors');
const { generate, edit, review } = await import('./designer.js');
const { evaluate, stats } = await import('../../shared/engine.js');
const { parseBrief } = await import('../../shared/brief.js');
const { aiEnabled, aiModel, renderImage } = await import('./gemini.js');
const { interviewTurn, buildReq } = await import('./interview.js');
const db = await import('./db.js');

const app = express();
app.use(async (req, res, next) => {
  // Load the latest store (Redis on Vercel) and make every JSON reply wait for pending writes.
  try { await db.ready(); } catch (e) { return res.status(500).json({ error: 'Storage unavailable: ' + e.message }); }
  const json = res.json.bind(res);
  res.json = (body) => { db.flush().then(() => json(body), () => json(body)); return res; };
  next();
});
app.use(cors());
app.use(express.json({ limit: '12mb' }));

const auth = (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  req.user = db.userFor(token);
  req.token = token;
  if (!req.user) return res.status(401).json({ error: 'Please log in.' });
  next();
};
const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); } catch (e) { res.status(400).json({ error: e.message || String(e) }); }
};

app.get('/api/health', (req, res) => res.json({ ok: true, storage: db.mode(), ai: aiEnabled(), model: aiEnabled() ? process.env.GEMINI_DESIGN_MODEL || 'gemini-2.5-flash' : null, reviewModel: aiEnabled() ? aiModel() : null }));

app.post('/api/auth/register', wrap((req, res) => res.json(db.register(req.body))));
app.post('/api/auth/login', wrap((req, res) => res.json(db.login(req.body))));
app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));
app.post('/api/auth/logout', auth, (req, res) => { db.logout(req.token); res.json({ ok: true }); });
app.post('/api/billing/plan', auth, wrap((req, res) => res.json(db.setPlan(req.user.id, req.body.plan, req.body.payment))));
app.post('/api/billing/settings', auth, wrap((req, res) => res.json({ user: db.saveBillingSettings(req.user.id, req.body) })));

app.post('/api/brief', wrap((req, res) => res.json(parseBrief(req.body.brief))));

// Streams progress lines as NDJSON, then the result.
app.post('/api/generate', auth, async (req, res) => {
  const q = db.checkQuota(req.user.id, 'designs');
  if (!q.ok) return res.status(402).json({ error: q.error, code: 'QUOTA_EXCEEDED' });
  let brief = String(req.body.brief || '').slice(0, 2000);
  let preset = null;
  if (req.body.collected) { const b = buildReq(req.body.collected); preset = b.req; brief = brief || b.brief; }
  res.setHeader('content-type', 'application/x-ndjson');
  res.setHeader('cache-control', 'no-cache');
  res.flushHeaders?.();
  const send = (o) => res.write(JSON.stringify(o) + '\n');
  const t0 = Date.now();
  try {
    const result = await generate(brief, (msg) => send({ type: 'progress', msg, t: Date.now() - t0 }), preset);
    result.brief = brief;
    const user = db.recordUsage(req.user.id, 'designs');
    send({ type: 'result', result, user, ms: Date.now() - t0 });
  } catch (e) {
    send({ type: 'error', error: e.message || String(e) });
  }
  await db.flush().catch(() => {}); // on Vercel, finish the Redis write before the function is frozen
  res.end();
});

// Interview agent: one guided question per call.
app.post('/api/interview', auth, wrap(async (req, res) => {
  const out = await interviewTurn(Array.isArray(req.body.history) ? req.body.history : [], req.body.collected || {}, String(req.body.lang || ''));
  const built = buildReq(out.collected);
  res.json({ ...out, req: built.req, brief: built.brief, feasibility: out.feasibility || [] });
}));

// Photoreal render: the 3D view snapshot plus the brief goes to the Gemini image model.
app.post('/api/render', auth, wrap(async (req, res) => {
  const q = db.checkQuota(req.user.id, 'renders');
  if (!q.ok) return res.status(402).json({ error: q.error, code: 'QUOTA_EXCEEDED' });
  const m = String(req.body.image || '').match(/^data:(image\/\w+);base64,(.+)$/);
  if (!m) throw new Error('Send the 3D snapshot as a data URL.');
  const r = req.body.req || {};
  const style = String(req.body.style || r.facade || 'modern');
  const what = r.kind === 'commercial' ? `a ${r.building || 'commercial building'}` : `a ${r.floors || 2}-storey family house`;
  const e = String(req.body.elevation || '').match(/^data:(image\/\w+);base64,(.+)$/);
  const floors = Math.max(1, Math.min(6, +r.floors || 2));
  const material = { modern: 'smooth white plaster, a few panels of grey stone cladding, slim black aluminium window frames, vertical wooden louvers on one bay', spanish: 'cream textured plaster, a thin band of terracotta tile eaves over the floor slabs, arched window heads only where the drawing shows them', brick: 'exposed red brick (gutka) with white plaster bands', jaali: 'cream plaster with one perforated terracotta jaali screen panel', classic: 'beige plaster with simple moulded window surrounds and a cornice band', glass: 'blue-grey glass curtain wall in aluminium mullions, aluminium composite panel bands, a signage band on the parapet', cad: 'smooth white plaster' }[style] || style;
  const prompt = `Image 1 is a 3D massing model seen from the street${e ? '; image 2 is the measured front elevation drawing of the same building' : ''}. Produce ONE photorealistic exterior photograph of this exact building: ${what} in ${r.society || r.city || 'Lahore'}, Pakistan, as built by a good local contractor.
STRICT GEOMETRY (most important): exactly ${floors} storey${floors > 1 ? 's' : ''} above a low plinth, a FLAT concrete roof with a plain parapet${floors > 1 ? ' and a small stair room (mumty) with a water tank on top' : ''}. Same box shapes, same setbacks and projections, same number and position of windows and doors as image 1${e ? ' and image 2' : ''}, same camera position and angle as image 1. Do NOT add towers, domes, turrets, pitched or tiled roofs, extra floors, balconies, arches or columns that are not in the model. Do not make it grander than the model.
MATERIALS: ${material}. Realistic, restrained finishes; concrete sunshades (chajjas) over windows casting soft shadows; slight weathering is fine.
CONTEXT: a typical Pakistani residential street in daylight, soft late-afternoon sun, light haze; ${r.boundary?.wall === false ? 'no boundary wall' : `a ${r.boundary?.height || 7} ft plastered boundary wall with a ${r.boundary?.gate || 'sliding'} black steel gate`}${r.boundary?.guardRoom ? ' and a small guard room' : ''}; a small front lawn, a few potted plants, one or two street trees on the footpath (not in the porch or driveway), a parked car, overhead wires optional.${r.pool ? ' The swimming pool is at the back and not visible from the street.' : ''}
Photograph look: 24-35 mm lens, eye level, natural colours, true-to-life scale, no people in front of the facade. No text, labels, dimensions or watermark.`;
  const img = await renderImage(m[2], m[1], prompt, e ? [{ mime: e[1], data: e[2] }] : []);
  const user = db.recordUsage(req.user.id, 'renders');
  res.json({ image: `data:${img.mime};base64,${img.data}`, model: img.model, prompt, user });
}));

app.post('/api/edit', auth, wrap(async (req, res) => {
  const q = db.checkQuota(req.user.id, 'edits');
  if (!q.ok) return res.status(402).json({ error: q.error, code: 'QUOTA_EXCEEDED' });
  const { script, req: r, instruction } = req.body;
  const out = await edit(script, r, String(instruction || '').slice(0, 500));
  if (out.ok && out.via === 'ai') out.user = db.recordUsage(req.user.id, 'edits');
  res.json(out);
}));

app.post('/api/check', wrap((req, res) => {
  const r = evaluate(req.body.script, req.body.req || {});
  res.json({ pass: r.pass, checks: r.checks, issueCount: r.issues.length, stats: stats(r.layout) });
}));

app.post('/api/review', auth, wrap(async (req, res) => res.json({ review: await review(req.body.script, req.body.req) })));

app.get('/api/projects', auth, (req, res) => res.json({ projects: db.listProjects(req.user.id) }));
app.post('/api/projects', auth, wrap((req, res) => res.json(db.saveProject(req.user.id, req.body))));
app.get('/api/projects/:id', auth, (req, res) => {
  const p = db.getProject(req.user.id, req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Not found' });
});
app.put('/api/projects/:id', auth, wrap((req, res) => {
  if (!db.getProject(req.user.id, req.params.id)) return res.status(404).json({ error: 'Not found' });
  res.json(db.saveProject(req.user.id, req.body, req.params.id));
}));
app.delete('/api/projects/:id', auth, (req, res) => res.json({ ok: db.deleteProject(req.user.id, req.params.id) }));

// Serve the built React app in production.
const dist = path.resolve(here, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}


export default app;
