import { useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from './lib/api.js';
import Auth from './components/Auth.jsx';
import Landing from './components/Landing.jsx';
import Studio from './components/Studio.jsx';
import BillingModal from './components/BillingModal.jsx';
import { getPlan, remainingFor } from '../../shared/plans.js';

const ago = (t) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString();
};

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [health, setHealth] = useState(null);
  const [projects, setProjects] = useState([]);
  const [current, setCurrent] = useState(null); // project id or null for new
  const [studioKey, setStudioKey] = useState(0);
  const [menu, setMenu] = useState(false);
  const [authMode, setAuthMode] = useState(null); // null = landing page, 'login' or 'register'
  const [chosenPlan, setChosenPlan] = useState('free');
  const [billingTab, setBillingTab] = useState(null); // null | 'plans' | 'settings'

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then(setHealth).catch(() => setHealth({ ok: false }));
    if (!getToken()) { setReady(true); return; }
    api('/api/auth/me').then((d) => setUser(d.user)).catch(() => setToken('')).finally(() => setReady(true));
  }, []);

  const loadProjects = useCallback(() => api('/api/projects').then((d) => setProjects(d.projects)).catch(() => {}), []);
  useEffect(() => { if (user) loadProjects(); }, [user, loadProjects]);

  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
    setToken('');
    setUser(null);
    setProjects([]);
    setCurrent(null);
  };

  const open = (id) => { setCurrent(id); setStudioKey((k) => k + 1); setMenu(false); };
  const remove = async (id) => {
    await api(`/api/projects/${id}`, { method: 'DELETE' });
    if (current === id) open(null);
    loadProjects();
  };

  const refreshUser = useCallback(() => api('/api/auth/me').then((d) => setUser(d.user)).catch(() => {}), []);

  if (!ready) return <div className="grid h-full place-items-center text-muted">Loading…</div>;
  if (!user && !authMode) return <Landing health={health} onStart={(planId = 'free') => { setChosenPlan(typeof planId === 'string' ? planId : 'free'); setAuthMode('register'); }} onLogin={() => setAuthMode('login')} />;
  if (!user) return <Auth key={`${authMode}-${chosenPlan}`} initialMode={authMode} initialPlan={chosenPlan} onBack={() => setAuthMode(null)} onAuth={(d) => { setToken(d.token); setUser(d.user); setAuthMode(null); }} health={health} />;

  const activePlan = getPlan(user.plan);
  const designsLeft = remainingFor(activePlan.id, user.usage, 'designs');

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button className="rounded-md border border-line px-2 py-1 text-sm lg:hidden" onClick={() => setMenu(!menu)} aria-label="Projects">☰</button>
          <Logo />
          <span className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold md:inline ${health?.ai ? 'bg-ok-soft text-ok' : 'bg-brick-soft text-brick'}`}>
            {health?.ai ? `AI on · ${health.model}` : 'AI off · templates only'}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-sm sm:gap-2.5">
          <button
            type="button"
            onClick={() => setBillingTab('plans')}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-bold text-ink hover:border-brick sm:gap-1.5 sm:px-3 sm:text-xs"
            title="View plans & usage"
          >
            <span className="text-brick">{activePlan.tier}</span>
            <span className="text-muted">·</span>
            <span>{designsLeft === Infinity ? '∞' : `${designsLeft}/${activePlan.limits.designs}`}</span>
            <span className="hidden sm:inline">left</span>
          </button>
          <button
            type="button"
            onClick={() => setBillingTab('settings')}
            className="btn-ghost !px-2.5 !py-1 text-xs sm:!px-3 sm:!py-1.5"
          >
            Billing
          </button>
          <span className="hidden text-muted md:inline">{user.name}{user.company ? ` · ${user.company}` : ''}</span>
          <button className="btn-ghost !px-2.5 !py-1 text-xs sm:!px-4 sm:!py-1.5 sm:text-sm" onClick={logout}>Log out</button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className={`${menu ? 'flex' : 'hidden'} absolute inset-y-[53px] left-0 z-20 w-72 flex-col border-r border-line bg-panel lg:static lg:flex`}>
          <div className="p-3">
            <button className="btn-primary w-full" onClick={() => open(null)}>+ New design</button>
          </div>
          <p className="px-4 pb-1 text-xs font-semibold text-muted">Saved designs</p>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
            {!projects.length && <p className="px-2 py-3 text-sm text-muted">Your designs are saved here automatically.</p>}
            {projects.map((p) => (
              <div key={p.id} className={`group mb-1 flex items-start gap-2 rounded-lg px-2 py-2 ${current === p.id ? 'bg-paper' : 'hover:bg-paper'}`}>
                <button className="min-w-0 flex-1 text-left" onClick={() => open(p.id)}>
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 flex-none rounded-full ${p.pass ? 'bg-ok' : 'bg-brick'}`} />
                    <span className="truncate text-sm font-semibold">{p.title}</span>
                  </div>
                  <div className="pl-4 text-xs text-muted">{p.versions} version{p.versions === 1 ? '' : 's'} · {ago(p.updated)}</div>
                </button>
                <button className="text-xs text-muted opacity-0 hover:text-brick group-hover:opacity-100" onClick={() => remove(p.id)} aria-label="Delete">✕</button>
              </div>
            ))}
          </div>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Studio key={studioKey} projectId={current} health={health} onSaved={(id) => { setCurrent(id); loadProjects(); refreshUser(); }} />
        </main>
      </div>
      {billingTab && (
        <BillingModal
          user={user}
          initialTab={billingTab}
          onClose={() => setBillingTab(null)}
          onUpdated={(u) => setUser(u)}
        />
      )}
    </div>
  );
}

export function Logo({ dark = false }) {
  const ink = dark ? '#ffffff' : '#1b1a17';
  return (
    <div className="flex items-center gap-2">
      <svg width="32" height="32" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M12 40V22l5-3.2V14h4v2.3L32 9l22 13.8V36L37 46.5v-5.6L49 33.4V25.5L32 14.8 17 24.2v13.2L12 40Z"
          fill="#c8371e"
        />
        <path
          d="M17 37.4 32 46.8l5-3.1v5.6L32 52.5 12 40l5-2.6Z"
          fill={ink}
        />
        <path
          d="M17 29.5h8.5v-2.2H28v4.8H17v-2.6ZM29.5 18.5H32v21h-2.5v-8.8h-4v-2.4h4v-9.8ZM22 35h4.5v5.8H22V35Z"
          fill={ink}
        />
        <path d="M35.5 22.8 45 28.5v3.2l-9.5 5.6V22.8Z" fill="#2f7a45" />
        <path d="M35.5 41.2 38 39.7v4.6l-2.5 1.5v-4.6Z" fill="#2f7a45" />
      </svg>
      <span className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
        Pakland<span className="text-brick">.ai</span>
      </span>
    </div>
  );
}
