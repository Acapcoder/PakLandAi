import { useState } from 'react';
import { api } from '../lib/api.js';
import { PLANS, getPlan } from '../../../shared/plans.js';

const METHODS = [
  { id: 'card', label: 'Card', placeholder: '4242 4242 4242 4242', defaultVal: '4242 4242 4242 4242' },
  { id: 'jazzcash', label: 'JazzCash', placeholder: '0300-1234567', defaultVal: '0300-1234567' },
  { id: 'easypaisa', label: 'Easypaisa', placeholder: '0345-1234567', defaultVal: '0345-1234567' },
  { id: 'raast', label: 'Raast ID', placeholder: '0300-1234567', defaultVal: '0300-1234567' },
];

export default function BillingModal({ user, onClose, onUpdated }) {
  const activePlan = getPlan(user?.plan);
  const [step, setStep] = useState('plans'); // 'plans' | 'checkout' | 'done'
  const [selected, setSelected] = useState(null);
  const [method, setMethod] = useState('card');
  const [account, setAccount] = useState(METHODS[0].defaultVal);
  const [expiry, setExpiry] = useState('12 / 28');
  const [cvc, setCvc] = useState('424');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [receipt, setReceipt] = useState(null);

  const pickMethod = (m) => {
    setMethod(m.id);
    setAccount(m.defaultVal);
    setErr('');
  };

  const selectPlan = async (plan) => {
    setErr('');
    if (plan.id === activePlan.id) return;
    if (plan.pricePkr === 0) {
      setBusy(true);
      try {
        const d = await api('/api/billing/plan', { method: 'POST', body: { plan: plan.id } });
        if (d.user) onUpdated(d.user);
        onClose();
      } catch (e) {
        setErr(e.message);
      } finally {
        setBusy(false);
      }
      return;
    }
    setSelected(plan);
    setStep('checkout');
  };

  const payDemo = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setErr('');
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 750));
      const masked = method === 'card'
        ? `•••• ${account.replace(/\D/g, '').slice(-4) || '4242'}`
        : account.trim() || '0300-1234567';
      const d = await api('/api/billing/plan', {
        method: 'POST',
        body: { plan: selected.id, payment: { method, account: masked } },
      });
      if (d.user) onUpdated(d.user);
      setReceipt(d.receipt);
      setStep('done');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const activeMethod = METHODS.find((m) => m.id === method) || METHODS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-line bg-paper text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-center justify-between gap-4 border-b border-line bg-panel px-6 py-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {step === 'plans' && 'Plans & Monthly Usage'}
              {step === 'checkout' && `Upgrade to ${selected?.name}`}
              {step === 'done' && 'Plan Activated'}
            </h2>
            {step === 'plans' && (
              <p className="mt-0.5 text-xs text-muted">
                This month: <b className="text-ink">{user.usage?.designs || 0}</b> designs ·{' '}
                <b className="text-ink">{user.usage?.edits || 0}</b> AI edits ·{' '}
                <b className="text-ink">{user.usage?.renders || 0}</b> renders
              </p>
            )}
          </div>
          <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={onClose}>✕</button>
        </div>

        {/* STEP 1: PLAN PICKER */}
        {step === 'plans' && (
          <div className="p-6">
            <div className="grid gap-4 md:grid-cols-3">
              {PLANS.map((p) => {
                const isCurrent = p.id === activePlan.id;
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col rounded-2xl border p-5 transition ${
                      isCurrent
                        ? 'border-ok bg-panel ring-2 ring-ok/20'
                        : p.featured
                          ? 'border-brick bg-panel ring-2 ring-brick/15'
                          : 'border-line bg-panel'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase">
                      <span className="text-muted">{p.tier}</span>
                      {isCurrent ? (
                        <span className="rounded-full bg-ok-soft px-2 py-0.5 text-ok">Active</span>
                      ) : p.featured ? (
                        <span className="rounded-full bg-brick-soft px-2 py-0.5 text-brick">Popular</span>
                      ) : null}
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold">{p.name}</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold tracking-tight">
                        {p.pricePkr === 0 ? 'PKR 0' : `PKR ${p.pricePkr.toLocaleString()}`}
                      </span>
                      <span className="text-xs font-semibold text-muted">/mo</span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-line bg-paper p-2 text-center text-[11px]">
                      <div>
                        <b className="block text-sm text-ink">{p.limits.designs ?? '∞'}</b>
                        <span className="text-muted">Designs</span>
                      </div>
                      <div className="border-x border-line">
                        <b className="block text-sm text-ink">{p.limits.edits ?? '∞'}</b>
                        <span className="text-muted">AI Edits</span>
                      </div>
                      <div>
                        <b className="block text-sm text-ink">{p.limits.renders ?? '∞'}</b>
                        <span className="text-muted">Renders</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isCurrent || busy}
                      onClick={() => selectPlan(p)}
                      className={`mt-5 w-full ${isCurrent ? 'btn-ghost' : p.featured ? 'btn-primary' : 'btn-dark'}`}
                    >
                      {isCurrent ? 'Current Plan' : p.pricePkr === 0 ? 'Switch to Free' : `Upgrade · PKR ${p.pricePkr.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
            {user.lastPayment && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-xs text-muted">
                <span>
                  Last receipt: <b className="text-ink">{user.lastPayment.id}</b> · {user.lastPayment.planName} (PKR {user.lastPayment.amountPkr.toLocaleString()})
                </span>
                <span className="font-semibold text-ok">Paid ({user.lastPayment.method})</span>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: THEMED DEMO CHECKOUT */}
        {step === 'checkout' && selected && (
          <form onSubmit={payDemo} className="grid gap-6 p-6 md:grid-cols-[0.95fr_1.05fr]">
            {/* Left summary box matching theme */}
            <div className="flex flex-col justify-between rounded-2xl border border-line bg-ink p-5 text-white">
              <div>
                <span className="inline-block rounded-md bg-brick px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                  Demo Checkout
                </span>
                <h3 className="mt-3 text-xl font-extrabold">{selected.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">PKR {selected.pricePkr.toLocaleString()}</span>
                  <span className="text-xs text-white/60">/month</span>
                </div>
                <div className="mt-5 space-y-2 border-t border-white/15 pt-4 text-xs text-white/80">
                  <div className="flex justify-between">
                    <span>Monthly Designs</span>
                    <b className="text-white">{selected.limits.designs ?? 'Unlimited'}</b>
                  </div>
                  <div className="flex justify-between">
                    <span>AI Live Edits</span>
                    <b className="text-white">{selected.limits.edits ?? 'Unlimited'}</b>
                  </div>
                  <div className="flex justify-between">
                    <span>Photoreal Renders</span>
                    <b className="text-white">{selected.limits.renders ?? 'Unlimited'}</b>
                  </div>
                  <div className="flex justify-between">
                    <span>DXF · SVG · 3D · Cost</span>
                    <b className="text-[#6fcf8b]">Included</b>
                  </div>
                </div>
              </div>
              <p className="mt-6 text-[11px] text-white/55">
                Simulated payment for demo &amp; presentation — no real card or wallet is charged.
              </p>
            </div>

            {/* Right payment inputs */}
            <div className="rounded-2xl border border-line bg-panel p-5">
              <span className="label">Payment Method</span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => pickMethod(m)}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${
                      method === m.id
                        ? 'border-brick bg-brick-soft text-brick'
                        : 'border-line bg-paper text-ink hover:border-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="label">
                    {method === 'card' ? 'Card Number (Demo)' : `${activeMethod.label} Account / Mobile`}
                  </span>
                  <input
                    className="input mt-1 !text-sm"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    placeholder={activeMethod.placeholder}
                    required
                  />
                </label>

                {method === 'card' && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="label">Expiry</span>
                      <input className="input mt-1 !text-sm" value={expiry} onChange={(e) => setExpiry(e.target.value)} required />
                    </label>
                    <label className="block">
                      <span className="label">CVC</span>
                      <input className="input mt-1 !text-sm" value={cvc} onChange={(e) => setCvc(e.target.value)} required />
                    </label>
                  </div>
                )}
              </div>

              {err && <p className="mt-3 rounded-lg bg-brick-soft px-3 py-2 text-xs font-semibold text-brick">{err}</p>}

              <div className="mt-5 flex items-center gap-2">
                <button type="button" className="btn-ghost" onClick={() => setStep('plans')} disabled={busy}>
                  ← Back
                </button>
                <button type="submit" className="btn-primary flex-1" disabled={busy}>
                  {busy ? 'Processing payment…' : `Pay PKR ${selected.pricePkr.toLocaleString()}`}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* STEP 3: RECEIPT CONFIRMATION */}
        {step === 'done' && receipt && (
          <div className="p-6">
            <div className="mx-auto max-w-md rounded-2xl border border-ok/30 bg-panel p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-xl font-extrabold text-ok">
                ✓
              </div>
              <h3 className="mt-3 text-xl font-extrabold">{receipt.planName} Active</h3>
              <p className="mt-1 text-sm text-muted">
                Demo payment confirmed. Your new monthly limits are live immediately.
              </p>
              <div className="mt-5 space-y-2 rounded-xl border border-line bg-paper p-4 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Receipt ID</span>
                  <b className="font-mono text-ink">{receipt.id}</b>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Amount Paid</span>
                  <b className="text-ink">PKR {receipt.amountPkr.toLocaleString()}</b>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Method</span>
                  <b className="uppercase text-ink">{receipt.method} · {receipt.account}</b>
                </div>
              </div>
              <button type="button" className="btn-primary mt-5 w-full" onClick={onClose}>
                Back to Studio
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
