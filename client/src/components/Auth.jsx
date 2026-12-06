import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Logo } from '../App.jsx';
import LegalModal from './LegalModal.jsx';
import { PLANS, getPlan } from '../../../shared/plans.js';

export default function Auth({ onAuth, initialMode = 'login', initialPlan = 'free', onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: '', company: '', email: '', password: '', plan: initialPlan || 'free' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [legalDoc, setLegalDoc] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [mode]);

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
    <div className="grid min-h-dvh lg:grid-cols-[1.08fr_1fr]">
      <section className="order-last flex flex-col justify-between bg-ink px-6 py-6 text-white lg:order-first lg:px-12 lg:py-8">
        <div className="flex items-center justify-between gap-3">
          <Logo dark />
          {onBack && (
            <button type="button" onClick={onBack} className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 hover:border-white hover:text-white">
              ← Back to home
            </button>
          )}
        </div>
        <div className="my-5 max-w-xl">
          <h1 className="text-3xl leading-[1.05] font-extrabold tracking-tight text-balance lg:text-4xl">
            Show your buyer three checked house plans at the first meeting.
          </h1>
          <p className="mt-3.5 text-sm leading-relaxed text-white/75 lg:text-base">
            Type the brief in plain words: “10 marla, double storey, 5 bedrooms, car porch”. Pakland.ai drafts layouts, a geometry engine checks every door, room and window, and you get floor plans, a 3D model, a cost estimate and CAD files in about a minute.
          </p>
          <ul className="mt-5 grid gap-2.5 text-xs text-white/85 sm:grid-cols-3">
            <li className="rounded-lg border border-white/15 p-3"><b className="block text-sm text-white">Days → 1 minute</b>for a first concept</li>
            <li className="rounded-lg border border-white/15 p-3"><b className="block text-sm text-white">Checked</b>doors, access, light, sizes, stairs</li>
            <li className="rounded-lg border border-white/15 p-3"><b className="block text-sm text-white">All features free</b>3 free designs/month</li>
          </ul>
        </div>
        <p className="text-[11px] text-white/50">For builders, plot dealers and families planning 3 to 20 marla homes. Concepts only: a licensed architect signs final drawings.</p>
      </section>

      <section className="order-first flex flex-col items-center justify-center p-5 lg:order-last lg:p-8">
        <div className="mb-4 flex w-full max-w-sm items-center justify-between lg:hidden">
          <Logo />
          {onBack && (
            <button type="button" onClick={onBack} className="btn-ghost !px-2.5 !py-1 text-xs">← Home</button>
          )}
        </div>
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login' ? 'Welcome back.' : 'All features unlocked on every plan. Change tiers anytime.'}
          </p>
          <div className="mt-4 space-y-2.5">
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
          <p className="mt-4 text-center text-[11px] text-muted">
            By continuing, you agree to our{' '}
            <button type="button" className="underline hover:text-ink" onClick={() => setLegalDoc('terms')}>Terms &amp; Conditions</button>
            {' '}and{' '}
            <button type="button" className="underline hover:text-ink" onClick={() => setLegalDoc('privacy')}>Privacy Policy</button>.
          </p>
        </form>
      </section>
      {legalDoc && <LegalModal doc={legalDoc} onSwitch={setLegalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
