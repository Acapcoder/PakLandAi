import { useEffect, useMemo, useRef, useState } from 'react';
import { api, generateStream } from '../lib/api.js';
import { toDxf, download, pkr } from '../lib/export.js';
import { evaluate, stats as statsOf, diff, floorName } from '../../../shared/engine.js';
import { describeReq } from '../../../shared/brief.js';
import PlanView from './PlanView.jsx';
import Interview, { Feasibility } from './Interview.jsx';
import PanZoom from './PanZoom.jsx';
import Viewer3D from './Viewer3D.jsx';
import ElevationView, { STYLES } from './ElevationView.jsx';
const AGENT_COLORS = { Brief: 'bg-paper text-ink', Knowledge: 'bg-ok-soft text-ok', Architect: 'bg-[#efe7fb] text-[#5b3aa6]', Designer: 'bg-[#e6eefb] text-[#1d4ed8]', Engine: 'bg-ink text-white', Reviewer: 'bg-brick-soft text-brick' };

const EXAMPLES = [
  '10 marla, 3 floors, 9 bedrooms with attached baths, car porch, drawing room',
  '5 marla double storey, 4 bedrooms, car porch',
  '1 kanal double storey, 6 bedrooms, drawing room, car porch, back lawn',
  '8 marla do manzil, 5 kamre, no porch, study',
];
const STEPS = [
  ['Read the brief', 'Plot, floors, rooms, must-haves'],
  ['Gemini drafts 3 concepts', 'As a layout script, never a drawing'],
  ['Engine checks', 'Doors, access, light, sizes, stairs'],
  ['Repair loop', 'Problems go back until fixed'],
  ['Plans, 3D, cost', 'All from one checked model'],
];

export const describeAny = (req) => req?.kind === 'commercial' ? `${req.building} · ${req.marla} marla (${req.plot.width} × ${req.plot.depth} ft) · ${req.floors} floors · ${(req.program || []).reduce((s, p) => s + p.count, 0)} programme rooms` : describeReq(req);

function snapshot(script, req) {
  const r = evaluate(script, req);
  return { pass: r.pass, checks: r.checks, issueCount: r.issues.length, stats: statsOf(r.layout) };
}

export default function Studio({ projectId, onSaved, health }) {
  const [brief, setBrief] = useState('');
  const [phase, setPhase] = useState(projectId ? 'loading' : 'brief');
  const [log, setLog] = useState([]);
  const [error, setError] = useState('');
  const [p, setP] = useState(null); // { id, title, brief, req, candidates, bestId, review, versions, activeVersion, ms }
  const [floor, setFloor] = useState(0);
  const [view, setView] = useState('plan');
  const [furnished, setFurnished] = useState(true);
  const [facade, setFacade] = useState('cad');
  useEffect(() => { if (p?.req?.facade) setFacade(p.req.facade); }, [p?.req?.facade]);
  const elevRef = useRef(null);
  const [focus, setFocus] = useState(null);
  const [instr, setInstr] = useState('');
  const [editing, setEditing] = useState(false);
  const [editMsg, setEditMsg] = useState(null);
  const [scriptText, setScriptText] = useState('');
  const [rates, setRates] = useState({ grey: 4200, full: 7800 });
  const [elapsed, setElapsed] = useState(0);
  const svgRef = useRef(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    if (!projectId) return;
    api(`/api/projects/${projectId}`).then((d) => { setP(d); setBrief(d.brief); setPhase('done'); }).catch((e) => { setError(e.message); setPhase('brief'); });
  }, [projectId]);

  useEffect(() => {
    if (phase !== 'running') return;
    const t0 = Date.now();
    const id = setInterval(() => setElapsed((Date.now() - t0) / 1000), 200);
    return () => clearInterval(id);
  }, [phase]);

  const version = p?.versions?.find((v) => v.id === p.activeVersion) || p?.versions?.at(-1);
  useEffect(() => { if (version) setScriptText(JSON.stringify(version.script, null, 1)); }, [version?.id]);
  useEffect(() => { if (version && (floor >= version.script.floors.length || (floor === -1 && !version.script.basement?.rows?.length))) setFloor(0); }, [version, floor]);

  // Autosave
  const persist = (next) => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const body = { title: next.title, brief: next.brief, req: next.req, candidates: next.candidates, bestId: next.bestId, review: next.review, versions: next.versions, activeVersion: next.activeVersion, pass: next.versions.find((v) => v.id === next.activeVersion)?.pass };
      try {
        if (next.id) { await api(`/api/projects/${next.id}`, { method: 'PUT', body }); onSaved(next.id); }
        else {
          const s = await api('/api/projects', { method: 'POST', body });
          setP((cur) => ({ ...cur, id: s.id }));
          onSaved(s.id);
        }
      } catch {}
    }, 400);
  };
  const update = (fn) => setP((cur) => { const next = fn(cur); persist(next); return next; });

  const addVersion = (cur, v) => {
    const id = (cur.versions.at(-1)?.id || 0) + 1;
    return { ...cur, versions: [...cur.versions, { ...v, id, at: Date.now() }], activeVersion: id };
  };

  const run = async (text = brief, collected = null) => {
    if (!text.trim() && !collected) return;
    setBrief(text);
    setPhase('running');
    setError('');
    setLog([]);
    try {
      const res = await generateStream(text, (m) => setLog((l) => [...l, m]), collected);
      text = res.brief || text;
      const best = res.candidates.find((c) => c.id === res.bestId);
      const next = {
        title: text.length > 60 ? `${text.slice(0, 57)}…` : text,
        brief: text, collected, req: res.req, candidates: res.candidates, bestId: res.bestId, review: res.review, ms: res.ms,
        versions: [{ id: 1, at: Date.now(), label: `Concept ${best.id}: ${best.title}`, concept: best.id, script: best.script, pass: best.pass, checks: best.checks, issueCount: best.issueCount, stats: best.stats, changes: [] }],
        activeVersion: 1,
      };
      setP(next);
      persist(next);
      setFloor(0);
      setPhase('done');
    } catch (e) {
      setError(e.message);
      setPhase('brief');
    }
  };

  const pickConcept = (c) => update((cur) => {
    const existing = [...cur.versions].reverse().find((v) => v.concept === c.id);
    if (existing) return { ...cur, activeVersion: existing.id };
    return addVersion(cur, { label: `Concept ${c.id}: ${c.title}`, concept: c.id, script: c.script, pass: c.pass, checks: c.checks, issueCount: c.issueCount, stats: c.stats, changes: [] });
  });

  const applyEdit = async (text = instr) => {
    if (!text.trim() || !version) return;
    setEditing(true);
    setEditMsg(null);
    try {
      const r = await api('/api/edit', { method: 'POST', body: { script: version.script, req: p.req, instruction: text } });
      if (r.ok) {
        update((cur) => addVersion({ ...cur, req: r.req || cur.req }, { label: text, concept: version.concept, script: r.script, pass: r.pass, checks: r.checks, issueCount: r.issueCount, stats: r.stats, changes: r.changes }));
        setEditMsg({ ok: true, text: `Applied ${r.via === 'engine' ? 'instantly by the engine' : 'as line edits by Gemini'}. ${r.pass ? 'Still passes every check.' : `${r.issueCount} problem(s) to look at.`}`, changes: r.changes });
        setInstr('');
      } else setEditMsg({ ok: false, text: r.message, changes: r.issues || [] });
    } catch (e) {
      setEditMsg({ ok: false, text: e.message });
    } finally {
      setEditing(false);
    }
  };

  const runScript = () => {
    try {
      const s = JSON.parse(scriptText);
      const snap = snapshot(s, p.req);
      update((cur) => addVersion(cur, { label: 'Hand edit of the script', concept: version.concept, script: s, ...snap, changes: diff(version.script, s) }));
      setEditMsg({ ok: snap.pass, text: snap.pass ? 'Your edit passes every check.' : `Your edit has ${snap.issueCount} problem(s).` });
    } catch (e) {
      setEditMsg({ ok: false, text: `The script is not valid JSON: ${e.message}` });
    }
  };

  const reReview = async () => {
    const r = await api('/api/review', { method: 'POST', body: { script: version.script, req: p.req } }).catch(() => null);
    if (r?.review) update((cur) => ({ ...cur, review: { ...r.review, version: version.id } }));
  };

  const exportSvg = () => {
    if (!svgRef.current) return;
    download(`naqsha-${floorName(floor).replace(' ', '-').toLowerCase()}.svg`, new XMLSerializer().serializeToString(svgRef.current), 'image/svg+xml');
  };

  const suggestions = useMemo(() => {
    const s = p?.review?.suggestions?.slice(0, 3) || [];
    return s.length ? s : ['make BED ROOM 1 two feet wider', 'add a store next to the kitchen', 'swap the kitchen and the stair'];
  }, [p?.review]);

  // ---------------- Brief + running ----------------
  if (phase === 'loading') return <div className="p-10 text-muted">Opening design…</div>;
  if (phase !== 'done' || !p || !version) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-8 lg:py-12">
        <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance lg:text-5xl">Apna ghar ya building imagine karein. We will ask, you answer.</h1>
        <p className="mt-3 mb-6 max-w-3xl text-lg text-muted">A guided interview, like sitting with an architect: plot, society, floors, rooms or programme, boundary wall, elevation. Houses, hospitals, nursing schools, gyms, offices. Answer in English, اردو or Roman Urdu.</p>
        {phase === 'running' ? null : <Interview busy={phase === 'running'} onGenerate={(collected, b) => run(b, collected)} />}
        {error && <p className="mt-4 rounded-lg bg-brick-soft px-4 py-3 text-sm text-brick">{error}</p>}
        {phase === 'running' ? (
          <div className="card mt-6 overflow-hidden">
            <div className="h-1 w-full bg-line"><div className="h-1 animate-pulse bg-brick" style={{ width: `${Math.min(95, 8 + log.length * 5)}%`, transition: 'width .4s' }} /></div>
            <ol className="max-h-80 space-y-1.5 overflow-y-auto p-4 text-sm">
              {log.map((m, i) => (
                <li key={i} className="flex items-start gap-3"><span className="w-12 flex-none text-right tabular-nums text-muted">{(m.t / 1000).toFixed(1)}s</span>{(() => { const mm = m.msg.match(/^\[(\w+)\] (.*)$/); const tag = mm?.[1]; return <><span className={`w-20 flex-none rounded px-1.5 py-0.5 text-center text-[11px] font-bold ${AGENT_COLORS[tag] || 'bg-paper'}`}>{tag || 'Agent'}</span><span className={/PASS|passes every/.test(m.msg) ? 'font-semibold text-ok' : ''}>{mm ? mm[2] : m.msg}</span></>; })()}</li>
              ))}
              <li className="flex gap-3 text-muted"><span className="w-12" /><span className="animate-pulse">working…</span></li>
            </ol>
          </div>
        ) : (
          <ol className="mt-10 grid gap-3 sm:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t-2 border-ink pt-3">
                <span className="text-xs font-semibold text-brick">Step {i + 1}</span>
                <b className="mt-1 block text-sm">{t}</b>
                <span className="text-sm text-muted">{d}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  }

  // ---------------- Results ----------------
  const st = version.stats;
  const nFloors = version.script.floors.length;
  const reviewStale = p.review?.version && p.review.version !== version.id;

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{describeAny(p.req)}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{p.title}</h1>
        </div>
        <button className="btn-ghost" onClick={() => { setP(null); setPhase('brief'); }}>Change the brief</button>
      </div>

      {/* concepts */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {p.candidates.map((c) => (
          <button key={c.id} onClick={() => pickConcept(c)} className={`min-w-44 flex-none rounded-xl border p-3 text-left transition ${version.concept === c.id ? 'border-ink bg-panel shadow-sm ring-2 ring-ink/10' : 'border-line bg-panel/60 hover:border-ink'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{c.source === 'ai' ? `Concept ${c.id}` : c.title}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${c.pass ? 'bg-ok-soft text-ok' : 'bg-brick-soft text-brick'}`}>{c.pass ? 'PASS' : `${c.issueCount} issue${c.issueCount > 1 ? 's' : ''}`}</span>
            </div>
            <div className="mt-0.5 text-xs text-muted">{c.source === 'ai' ? `${c.title} · AI${c.rounds ? `, ${c.rounds} repair${c.rounds > 1 ? 's' : ''}` : ''}` : 'Code template, no AI'}</div>
            <div className="mt-1 text-xs">{p.req.kind === 'commercial' ? `${c.stats.rooms ?? ''} rooms · ` : `${c.stats.bedrooms} bed · ${c.stats.baths} bath · `}{c.stats.covered.toLocaleString()} sq ft</div>
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* canvas */}
        <section className="card flex h-[78vh] min-h-[520px] flex-col self-start overflow-hidden xl:sticky xl:top-3 xl:h-[max(560px,calc(100vh-270px))]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div className="flex gap-1">
              {['plan', 'elevation', '3d'].map((v) => (
                <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === v ? 'bg-ink text-white' : 'hover:bg-paper'}`}>{v === 'plan' ? 'Floor plans' : v === 'elevation' ? 'Front elevation' : '3D model'}</button>
              ))}
            </div>
            {view !== 'plan' && (
              <label className="flex items-center gap-2 text-xs font-semibold">Facade
                <select className="rounded-md border border-line bg-white px-2 py-1" value={facade} onChange={(e) => setFacade(e.target.value)}>{Object.entries(STYLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
              </label>
            )}
            {view === 'plan' && (
              <div className="flex flex-wrap items-center gap-1">
                {version.script.basement?.rows?.length > 0 && <button onClick={() => setFloor(-1)} className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${floor === -1 ? 'border-ink bg-paper' : 'border-transparent hover:border-line'}`}>Basement</button>}
                {version.script.floors.map((f, i) => (
                  <button key={i} onClick={() => setFloor(i)} className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${floor === i ? 'border-ink bg-paper' : 'border-transparent hover:border-line'}`}>{floorName(i)}</button>
                ))}
                <span className="ml-2 inline-flex overflow-hidden rounded-md border border-line text-xs font-semibold">{[['Structural', false], ['Furnished', true]].map(([t, v]) => <button key={t} onClick={() => setFurnished(v)} className={`px-2.5 py-1 ${furnished === v ? 'bg-ink text-white' : ''}`}>{t}</button>)}</span>
              </div>
            )}
          </div>
          <div className="relative min-h-0 flex-1 bg-white">
            {view === 'plan'
              ? <PanZoom resetKey={`plan-${floor}`}><PlanView ref={svgRef} script={version.script} req={p.req} floor={floor} furnished={furnished} focus={focus} /></PanZoom>
              : view === 'elevation'
                ? <PanZoom resetKey="elev"><ElevationView ref={elevRef} script={version.script} req={p.req} style={facade} /></PanZoom>
                : <Viewer3D script={version.script} req={p.req} styleKey={facade === 'cad' ? 'modern' : facade} />}
          </div>
          {/* edit bar */}
          <div className="border-t border-line p-3">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); applyEdit(); }}>
              <input className="input" value={instr} onChange={(e) => setInstr(e.target.value)} placeholder={'Change it in plain words: "make BED ROOM 2 three feet wider"'} disabled={editing} />
              <button className="btn-dark flex-none" disabled={editing || !instr.trim()}>{editing ? 'Re-checking…' : 'Apply'}</button>
            </form>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((s) => <button key={s} className="rounded-full border border-line px-2.5 py-1 text-xs hover:border-ink" onClick={() => applyEdit(s)} disabled={editing}>{s}</button>)}
            </div>
            {editMsg && (
              <div className={`mt-2 max-h-24 overflow-y-auto rounded-lg px-3 py-2 text-sm ${editMsg.ok ? 'bg-ok-soft text-ok' : 'bg-brick-soft text-brick'}`}>
                <b>{editMsg.text}</b>
                {!!editMsg.changes?.length && <ul className="mt-1 list-disc pl-5 text-xs text-ink/80">{editMsg.changes.slice(0, 8).map((c) => <li key={c}>{c}</li>)}</ul>}
              </div>
            )}
          </div>
        </section>

        {/* side panels */}
        <aside className="space-y-4">
          <div className={`card p-4 ${version.pass ? 'border-ok/40' : 'border-brick/40'}`}>
            <div className="flex items-center justify-between">
              <span className={`text-lg font-extrabold ${version.pass ? 'text-ok' : 'text-brick'}`}>{version.pass ? '✓ Passes every check' : `${version.issueCount} problem${version.issueCount > 1 ? 's' : ''} found`}</span>
              {p.ms && <span className="text-xs text-muted">designed in {(p.ms / 1000).toFixed(0)} s</span>}
            </div>
            <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
              {(p.req.kind === 'commercial' ? [['Rooms', st.rooms ?? '–'], ['Programme', (p.req.program || []).reduce((s2, x) => s2 + x.count, 0)], ['Floors', st.floors], ['Covered sq ft', st.covered.toLocaleString()]] : [['Bedrooms', st.bedrooms], ['Baths', st.baths], ['Floors', st.floors], ['Covered sq ft', st.covered.toLocaleString()]]).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-paper px-1 py-2"><dd className="text-lg font-bold tabular-nums">{v}</dd><dt className="text-[11px] text-muted">{k}</dt></div>
              ))}
            </dl>
          </div>

          {!!p.req?.feasibility?.length && <div className="card p-4"><h3 className="font-bold">Architect's notes</h3><p className="text-xs text-muted">What could not be built exactly as asked, and what was done instead.</p><Feasibility items={p.req.feasibility} title="" /></div>}

          {p.req?.kb && (
            <div className="card p-4">
              <div className="flex items-center justify-between gap-2"><h3 className="font-bold">Pakistani rules applied</h3><span className="rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-bold text-ok">{p.req.kb.authority === 'General' ? 'General practice' : p.req.kb.authority}</span></div>
              {p.req.site && <p className="mt-1 text-sm">Setbacks: front {p.req.site.front} ft, rear {p.req.site.rear} ft, sides {p.req.site.side} ft → buildable <b>{p.req.plot.width} × {p.req.plot.depth} ft</b> on a {p.req.site.width} × {p.req.site.depth} ft plot. Coverage {Math.round((st.perFloor[0] / (p.req.site.width * p.req.site.depth)) * 100)}% (limit about {Math.round((p.req.site.coverage || 0.8) * 100)}%).</p>}
              <ul className="mt-2 space-y-1.5">
                {p.req.kb.rules.map((r) => (
                  <li key={r.id}><details className="text-sm"><summary className="cursor-pointer"><span className="font-semibold">{r.title}</span> <span className="text-xs text-muted">· {r.authority}</span></summary><p className="mt-1 text-xs text-muted">{r.text}</p></details></li>
                ))}
              </ul>
              {!!p.review?.rules?.length && <div className="mt-2 rounded-lg bg-paper p-2 text-xs"><b>Reviewer on the rules:</b><ul className="mt-1 list-disc pl-4">{p.review.rules.map((x) => <li key={x}>{x}</li>)}</ul></div>}
              <p className="mt-2 text-[11px] text-muted">Typical figures; confirm the current bylaw with your authority before approval.</p>
            </div>
          )}

          <div className="card p-4">
            <h3 className="font-bold">Engine checks</h3>
            <ul className="mt-2 space-y-2">
              {version.checks.map((c) => (
                <li key={c.id} className="text-sm">
                  <div className="flex gap-2"><span className={c.pass ? 'text-ok' : 'text-brick'}>{c.pass ? '✓' : '✕'}</span><span className={c.pass ? '' : 'font-semibold'}>{c.label}</span></div>
                  {!c.pass && (
                    <ul className="mt-1 space-y-1 pl-6">
                      {c.issues.slice(0, 6).map((i, k) => (
                        <li key={k}><button className="text-left text-xs text-brick hover:underline" onClick={() => { if (i.floor !== undefined) setFloor(i.floor); setView('plan'); setFocus(i.room || null); }}>{i.msg}</button></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {p.review && (
            <div className="card p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">AI architect's review</h3>
                <span className="rounded-lg bg-ink px-2.5 py-1 text-sm font-bold text-white">{p.review.score}/10</span>
              </div>
              {reviewStale && <p className="mt-1 text-xs text-muted">Written for an earlier version.</p>}
              {[['Strengths', p.review.strengths, 'text-ok'], ['Concerns', p.review.concerns, 'text-brick']].map(([t, items, cls]) => !!items?.length && (
                <div key={t} className="mt-2"><p className={`text-xs font-semibold ${cls}`}>{t}</p><ul className="list-disc space-y-0.5 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul></div>
              ))}
              <button className="mt-3 text-xs font-semibold underline" onClick={reReview}>Review this version again</button>
            </div>
          )}

          <div className="card p-4">
            <h3 className="font-bold">Construction cost estimate</h3>
            <p className="text-xs text-muted">{st.covered.toLocaleString()} sq ft covered. Default rates are rough; set your city's rate.</p>
            {[['grey', 'Grey structure'], ['full', 'Complete, standard finish']].map(([k, label]) => (
              <div key={k} className="mt-3 flex items-center justify-between gap-2">
                <div><p className="text-sm font-semibold">{label}</p><p className="text-lg font-bold tabular-nums whitespace-nowrap">{pkr(st.covered * rates[k])}</p></div>
                <label className="text-right text-xs text-muted">PKR / sq ft<input type="number" className="input mt-1 !w-24 !py-1.5 text-right" value={rates[k]} onChange={(e) => setRates({ ...rates, [k]: Math.max(0, +e.target.value || 0) })} /></label>
              </div>
            ))}
          </div>

          <div className="card p-4">
            <h3 className="font-bold">Export</h3>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => download('naqsha-plan.dxf', toDxf(version.script, p.req), 'application/dxf')}>DXF (AutoCAD)</button>
              <button className="btn-ghost" onClick={() => { setView('plan'); setTimeout(exportSvg, 50); }}>SVG plan</button>
              <button className="btn-ghost" onClick={() => { setView('elevation'); setTimeout(() => elevRef.current && download('front-elevation.svg', new XMLSerializer().serializeToString(elevRef.current), 'image/svg+xml'), 80); }}>Elevation SVG</button>
              <button className="btn-ghost" onClick={() => download('naqsha-script.json', JSON.stringify(version.script, null, 2), 'application/json')}>Layout script</button>
              <button className="btn-ghost" onClick={() => window.print()}>Print</button>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="font-bold">Versions</h3>
            <ol className="mt-2 max-h-56 space-y-1 overflow-y-auto">
              {[...p.versions].reverse().map((v) => (
                <li key={v.id}>
                  <button onClick={() => update((cur) => ({ ...cur, activeVersion: v.id }))} className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${v.id === version.id ? 'bg-paper font-semibold' : 'hover:bg-paper'}`}>
                    <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${v.pass ? 'bg-ok' : 'bg-brick'}`} />
                    <span className="min-w-0 flex-1"><span className="block truncate">v{v.id} · {v.label}</span>{!!v.changes?.length && <span className="block truncate text-xs font-normal text-muted">{v.changes[0]}{v.changes.length > 1 ? ` +${v.changes.length - 1} more` : ''}</span>}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <details className="card p-4">
            <summary className="cursor-pointer font-bold">Layout script (advanced)</summary>
            <p className="mt-1 text-xs text-muted">This is what the AI writes. Edit it and run the checks yourself.</p>
            <textarea className="input mt-2 h-64 font-mono !text-xs" value={scriptText} onChange={(e) => setScriptText(e.target.value)} spellCheck={false} />
            <button className="btn-dark mt-2 w-full" onClick={runScript}>Run the checks on my edit</button>
          </details>
        </aside>
      </div>
      {nFloors > 1 && view === 'plan' && <p className="mt-3 text-xs text-muted">Tip: switch floors above the plan; the 3D model shows how they stack.</p>}
    </div>
  );
}
