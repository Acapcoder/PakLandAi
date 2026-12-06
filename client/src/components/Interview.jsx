import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

// The client picks the interview language once; every question and option stays in it.
const LANG_KEY = 'pakland.lang';
const NASTALIQ = { fontFamily: '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Segoe UI", Tahoma, sans-serif' };
const UI = {
  en: { thinking: 'Pakland Architect is thinking…', placeholder: 'Type your answer…', send: 'Send', tip: 'Tip: shift-click to pick several options.', skip: 'Skip the rest and design', skipMsg: 'That is enough, please design it now.', change: 'Change language' },
  roman: { thinking: 'Pakland Architect soch rahe hain…', placeholder: 'Apna jawab likhein…', send: 'Bhejein', tip: 'Kai options chunne ke liye shift dabakar click karein.', skip: 'Baqi chhor dein, design karein', skipMsg: 'Bas itna kaafi hai, ab design kar dein.', change: 'Zaban badlein' },
  ur: { thinking: 'پاک لینڈ آرکیٹیکٹ سوچ رہے ہیں…', placeholder: 'اپنا جواب لکھیں…', send: 'بھیجیں', tip: 'کئی آپشن چننے کے لیے شفٹ دبا کر کلک کریں۔', skip: 'باقی چھوڑیں، ڈیزائن کریں', skipMsg: 'بس اتنا کافی ہے، اب ڈیزائن کر دیں۔', change: 'زبان بدلیں' },
};
const CHOICES = [
  { id: 'en', label: 'English', hint: 'Questions in English' },
  { id: 'roman', label: 'Roman Urdu', hint: 'Sawal Roman Urdu mein' },
  { id: 'ur', label: 'اردو', hint: 'سوالات اردو میں', urdu: true },
];

// Guided intake: the interview agent asks one question at a time (English + Roman Urdu),
// understands English, اردو and Roman Urdu answers, and fills a structured spec the designer uses.
export default function Interview({ onGenerate, busy }) {
  const [history, setHistory] = useState([]); // {role, text, ur?, field?, options?}
  const [turn, setTurn] = useState(null);
  const [collected, setCollected] = useState({});
  const [req, setReq] = useState(null);
  const [brief, setBrief] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState([]);
  const [lang, setLang] = useState(() => { try { return sessionStorage.getItem(LANG_KEY) || ''; } catch { return ''; } });
  const t = UI[lang] || UI.en;
  const urdu = lang === 'ur';
  const endRef = useRef(null);

  const ask = async (hist, col, l = lang) => {
    setLoading(true);
    setError('');
    try {
      const r = await api('/api/interview', { method: 'POST', body: { history: hist.map(({ role, text: x, field }) => ({ role, text: x, field })), collected: col, lang: l } });
      setTurn(r);
      setCollected(r.collected || {});
      setReq(r.req);
      setBrief(r.brief);
      setHistory([...hist, { role: 'assistant', text: r.question, field: r.field, note: r.note, source: r.source }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (lang) ask([], {}, lang); }, []);
  const choose = (l) => { try { sessionStorage.setItem(LANG_KEY, l); } catch {} setLang(l); setHistory([]); setCollected({}); setReq(null); setTurn(null); setBrief(''); ask([], {}, l); };
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [history.length, loading]);

  const answer = (a) => {
    const v = String(a || '').trim();
    if (!v || loading) return;
    const hist = [...history, { role: 'user', text: v, field: turn?.field }];
    setHistory(hist);
    setText('');
    setPicked([]);
    ask(hist, collected);
  };
  const restart = () => { setHistory([]); setCollected({}); setReq(null); setTurn(null); setBrief(''); ask([], {}); };
  const changeLang = () => { try { sessionStorage.removeItem(LANG_KEY); } catch {} setLang(''); setHistory([]); setCollected({}); setReq(null); setTurn(null); setBrief(''); };

  const steps = history.filter((h) => h.role === 'assistant').length;
  const done = turn?.done;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="card flex h-[68dvh] min-h-[380px] flex-col overflow-hidden lg:h-[calc(100dvh-146px)] lg:max-h-[760px]">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-xs font-bold text-white">PA</span>
            <div><b>Pakland Architect</b><div className="text-[11px] text-muted">Interview agent · English, اردو, Roman Urdu</div></div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span>Question {Math.max(1, steps)}{done ? ' · done' : ''}</span>
            {lang && <button className="underline hover:text-ink" onClick={changeLang} disabled={loading}>{t.change}</button>}
            <button className="underline hover:text-ink" onClick={restart} disabled={loading || !lang}>Start over</button>
          </div>
        </div>
        {!lang && (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
            <div>
              <p className="text-lg font-semibold">Which language should we talk in?</p>
              <p className="mt-1 text-sm text-muted">Aap kis zaban mein baat karna chahenge? · <span dir="rtl" style={NASTALIQ}>آپ کس زبان میں بات کرنا چاہیں گے؟</span></p>
            </div>
            <div className="grid w-full max-w-lg gap-3 sm:grid-cols-3">
              {CHOICES.map((c) => (
                <button key={c.id} onClick={() => choose(c.id)} className="rounded-xl border border-line bg-panel px-4 py-4 transition hover:border-ink hover:shadow-sm">
                  <div className={c.urdu ? 'text-xl font-semibold' : 'text-base font-semibold'} style={c.urdu ? NASTALIQ : undefined}>{c.label}</div>
                  <div className="mt-1 text-xs text-muted" dir="auto" style={c.urdu ? NASTALIQ : undefined}>{c.hint}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        {lang && <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {history.map((h, i) => h.role === 'assistant' ? (
            <li key={i} className="max-w-[85%]">
              <div className="rounded-2xl rounded-tl-sm bg-paper px-4 py-2.5">
                <div dir="auto" className={urdu ? 'text-lg font-medium leading-loose' : 'text-[15px] font-medium'} style={urdu ? NASTALIQ : undefined}>{h.text}</div>
              </div>
              {h.note && <div className="mt-1 text-[11px] text-brick">{h.note}</div>}
            </li>
          ) : (
            <li key={i} className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-ink px-4 py-2 text-[15px] text-white" dir="auto" style={urdu ? NASTALIQ : undefined}>{h.text}</li>
          ))}
          {loading && <li className="text-sm text-muted animate-pulse" dir="auto" style={urdu ? NASTALIQ : undefined}>{t.thinking}</li>}
          <div ref={endRef} />
        </ol>}
        {lang && !done && turn && (
          <div className="border-t border-line p-3">
            {!!turn.options?.length && (
              <div className="mb-2 flex flex-wrap gap-2">
                {turn.options.map((o) => (
                  <button key={o} type="button" dir="auto" disabled={loading}
                    onClick={(e) => (e.shiftKey ? setPicked((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o])) : answer(o))}
                    style={urdu ? NASTALIQ : undefined} className={`rounded-full border px-3 py-1.5 text-sm transition hover:border-ink disabled:opacity-50 ${picked.includes(o) ? 'border-ink bg-ink text-white' : 'border-line bg-panel'}`}>{o}</button>
                ))}
                {picked.length > 1 && <button className="btn-dark !py-1.5 text-sm" onClick={() => answer(picked.join(', '))}>Send {picked.length} choices</button>}
              </div>
            )}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); answer(text); }}>
              <input className="input flex-1" dir="auto" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.placeholder} disabled={loading} style={urdu ? NASTALIQ : undefined} />
              <button className="btn-dark" disabled={loading || !text.trim()}>{t.send}</button>
            </form>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted">
              <span dir="auto">{t.tip}</span>
              {steps >= 3 && <button className="underline hover:text-ink" onClick={() => answer(t.skipMsg)} disabled={loading}>{t.skip}</button>}
            </div>
          </div>
        )}
        {error && <p className="m-3 rounded-lg bg-brick-soft px-3 py-2 text-sm text-brick">{error} <button className="underline" onClick={() => ask(history.filter((h, i) => !(i === history.length - 1 && h.role === 'assistant')), collected)}>Retry</button></p>}
      </div>

      <aside className="card self-start p-4 lg:sticky lg:top-2 lg:max-h-[calc(100dvh-146px)] lg:overflow-y-auto">
        <h3 className="label">Your brief so far</h3>
        <Spec c={collected} req={req} />
        <Feasibility items={turn?.feasibility || []} />
        {brief && Object.keys(collected).length > 0 && <p className="mt-3 rounded-lg bg-paper p-2.5 text-xs text-muted">{brief}</p>}
        <button className="btn-primary mt-4 w-full" disabled={busy || loading || !req || !(collected.plot && (collected.kind === 'commercial' ? collected.building : true))} onClick={() => onGenerate(collected, brief)}>
          {busy ? 'Designing…' : done ? 'Generate 3 checked designs' : 'Generate with what I have'}
        </button>
        <p className="mt-2 text-[11px] text-muted">Answers become a structured spec. The Knowledge agent adds Pakistani bylaws for your society, then three AI designers draft concepts that the geometry engine checks.</p>
      </aside>
    </div>
  );
}

function Spec({ c, req }) {
  const plot = c.plot?.width ? `${c.plot.width} × ${c.plot.depth} ft` : c.plot?.marla ? `${c.plot.marla} marla${req?.plot ? ` (${req.plot.width} × ${req.plot.depth} ft)` : ''}` : null;
  const rows = [
    ['Building', c.kind === 'commercial' ? c.building : c.kind ? 'House' : null],
    ['Location', [c.society, c.city].filter(Boolean).join(', ') || null],
    ['Plot', plot ? `${plot}${c.corner ? ', corner' : ''}` : null],
    ['Floors', c.floors],
    ...(c.kind === 'commercial'
      ? [['Programme', (c.program?.length ? c.program : req?.program || []).map((p) => `${p.count}× ${p.name}`).join(', ') || null]]
      : [['Bedrooms', c.bedrooms ? `${c.bedrooms}${c.attachedBaths !== false ? ', attached baths' : ''}` : null], ['Also', [c.drawing && 'drawing room', c.porch && 'car porch', c.basement && 'basement', c.pool && 'swimming pool', ...(c.extras || [])].filter(Boolean).join(', ') || null]]),
    ['Boundary', c.boundary ? (c.boundary.wall === false ? 'No wall' : `${c.boundary.height || 7} ft wall, ${c.boundary.gate || 'sliding'} gate${c.boundary.guardRoom ? ', guard room' : ''}`) : null],
    ['Elevation', c.facade],
    ['Budget', c.budget],
  ];
  return (
    <dl className="mt-2 space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-3 border-b border-line/60 pb-1.5 last:border-0">
          <dt className="w-20 flex-none text-muted">{k}</dt>
          <dd className={v ? 'font-medium' : 'text-muted/60'}>{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

// Architect's rules: what cannot be built as asked (block) or needs a compromise (note), from the bylaws and plot size.
export function Feasibility({ items, title = "Architect's check" }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3 space-y-2">
      {title && <h4 className="label">{title}</h4>}
      {items.map((i, k) => (
        <div key={k} className={`rounded-lg border px-2.5 py-2 text-xs ${i.level === 'block' ? 'border-brick/40 bg-brick-soft text-brick' : 'border-ok/35 bg-ok-soft text-ink'}`}>
          <b className={i.level === 'block' ? 'text-brick' : 'text-ok'}>{i.level === 'block' ? 'Not possible: ' : 'Practical approach: '}</b>{i.msg}
          <div className="mt-1 opacity-85">{i.level === 'block' ? 'Fix: ' : 'How to do it: '}{i.fix}</div>
          {i.rule && <div className="mt-0.5 text-[10px] opacity-60">Rule: {i.rule}</div>}
        </div>
      ))}
    </div>
  );
}
