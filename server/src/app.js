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

app.post('/api/brief', wrap((req, res) => res.json(parseBrief(req.body.brief))));

// Streams progress lines as NDJSON, then the result.
app.post('/api/generate', auth, async (req, res) => {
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
    send({ type: 'result', result, ms: Date.now() - t0 });
  } catch (e) {
    send({ type: 'error', error: e.message || String(e) });
  }
  res.end();
});

// Interview agent: one guided question per call.
app.post('/api/interview', auth, wrap(async (req, res) => {
  const out = await interviewTurn(Array.isArray(req.body.history) ? req.body.history : [], req.body.collected || {});
  const built = buildReq(out.collected);
  res.json({ ...out, req: built.req, brief: built.brief });
}));

// Photoreal render: the 3D view snapshot plus the brief goes to the Gemini image model.
app.post('/api/render', auth, wrap(async (req, res) => {
  const m = String(req.body.image || '').match(/^data:(image\/\w+);base64,(.+)$/);
  if (!m) throw new Error('Send the 3D snapshot as a data URL.');
  const r = req.body.req || {};
  const style = String(req.body.style || r.facade || 'modern');
  const what = r.kind === 'commercial' ? `a ${r.building || 'commercial building'}` : `a ${r.floors || 2}-storey family house`;
  const prompt = `Turn this 3D massing model into a photorealistic architectural exterior render of ${what} in ${r.society || r.city || 'Lahore'}, Pakistan. Keep the exact massing, number of floors, window and door positions and camera angle. Facade style: ${style} (${{ modern: 'white plaster, grey stone cladding, black aluminium frames, wooden louvers', spanish: 'arched openings, terracotta roof tiles, cream textured plaster', brick: 'exposed red brick (gutka) with white trims', jaali: 'perforated terracotta jaali screen, cream plaster', classic: 'columns, cornices and moulded window frames, beige stone', glass: 'blue-grey glass curtain wall, aluminium composite panels, signage band', cad: 'clean white render' }[style] || style}). Pakistani street context: boundary wall${r.boundary?.gate ? ` with a ${r.boundary.gate} steel gate` : ''}, green lawn, potted plants, a parked car, clear evening sky, warm lights inside. No text or watermark.`;
  const img = await renderImage(m[2], m[1], prompt);
  res.json({ image: `data:${img.mime};base64,${img.data}`, model: img.model, prompt });
}));

app.post('/api/edit', auth, wrap(async (req, res) => {
  const { script, req: r, instruction } = req.body;
  res.json(await edit(script, r, String(instruction || '').slice(0, 500)));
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
