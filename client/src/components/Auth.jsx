import { useState } from 'react';
import { api } from '../lib/api.js';
import { Logo } from '../App.jsx';
import { PLANS, getPlan } from '../../../shared/plans.js';

export default function Auth({ onAuth, initialMode = 'login', initialPlan = 'free', onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: '', company: '', email: '', password: '', plan: initialPlan || 'free' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      onAuth(await api(`/api/auth/${mode}`, { method: 'POST', body: f }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const plan = getPlan(f.plan);

  return (
    <div className="grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between bg-ink p-8 text-white lg:p-14">
        <div className="flex items-center justify-between gap-3">
          <Logo dark />
          {onBack && (
            <button type="button" onClick={onBack} className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 hover:border-white hover:text-white">
              ← Back to home
            </button>
          )}
        </div>
        <div className="my-10 max-w-xl">
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance lg:text-5xl">
            Show your buyer three checked house plans at the first meeting.
          </h1>
          <p className="mt-5 text-lg text-white/75">
            Type the brief in plain words: “10 marla, double storey, 5 bedrooms, car porch”. Pakland.ai drafts layouts, a geometry engine checks every door, room and window, and you get floor plans, a 3D model, a cost estimate and CAD files in about a minute.
          </p>
          <ul className="mt-8 grid gap-3 text-sm text-white/85 sm:grid-cols-3">
            <li className="rounded-lg border border-white/15 p-3"><b className="block text-base text-white">Days → 1 minute</b>for a first concept</li>
            <li className="rounded-lg border border-white/15 p-3"><b className="block text-base text-white">Checked</b>doors, access, light, sizes, stairs</li>
            <li className="rounded-lg border border-white/15 p-3"><b className="block text-base text-white">All features free</b>3 free designs/month</li>
          </ul>
        </div>
        <p className="text-xs text-white/50">For builders, plot dealers and families planning 3 to 20 marla homes. Concepts only: a licensed architect signs final drawings.</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login' ? 'Welcome back.' : 'All features unlocked on every plan. Change tiers anytime.'}
          </p>
          <div className="mt-6 space-y-3">
            {mode === 'register' && (
              <>
                <label className="block">
                  <span className="label">Plan</span>
                  <select className="input mt-1" value={f.plan} onChange={set('plan')}>
                    {PLANS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.tier} — {p.name} ({p.pricePkr === 0 ? 'Free' : `PKR ${p.pricePkr.toLocaleString()}/mo`} · {p.limits.designs ?? 'Unlimited'} designs)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block"><span className="label">Your name</span><input className="input mt-1" value={f.name} onChange={set('name')} required /></label>
                <label className="block"><span className="label">Company (optional)</span><input className="input mt-1" value={f.company} onChange={set('company')} placeholder="e.g. Al-Noor Builders" /></label>
              </>
            )}
            <label className="block"><span className="label">Email</span><input className="input mt-1" type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
            <label className="block"><span className="label">Password</span><input className="input mt-1" type="password" value={f.password} onChange={set('password')} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
          </div>
          {err && <p className="mt-3 rounded-lg bg-brick-soft px-3 py-2 text-sm text-brick">{err}</p>}
          <button className="btn-primary mt-5 w-full" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : `Start on ${plan.name}`}
          </button>
          <p className="mt-4 text-center text-sm text-muted">
            {mode === 'login' ? 'New here? ' : 'Have an account? '}
            <button type="button" className="font-semibold text-ink underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
              {mode === 'login' ? 'Create an account' : 'Log in'}
            </button>
          </p>
        </form>
      </section>
    </div>
  );
}
