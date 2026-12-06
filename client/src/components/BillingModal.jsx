import { useState } from 'react';
import { api } from '../lib/api.js';
import { PLANS, getPlan } from '../../../shared/plans.js';
import LegalModal from './LegalModal.jsx';

export default function BillingModal({ user, initialTab = 'plans', onClose, onUpdated }) {
  const activePlan = getPlan(user?.plan);
  const [tab, setTab] = useState(initialTab); // 'plans' | 'settings'
  const [confirmPlan, setConfirmPlan] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [legalDoc, setLegalDoc] = useState(null);
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [err, setErr] = useState('');

  const [billing, setBilling] = useState({
    name: user?.billing?.name || user?.name || '',
    company: user?.billing?.company || user?.company || '',
    email: user?.billing?.email || user?.email || '',
    city: user?.billing?.city || '',
    cycle: user?.billing?.cycle || 'monthly',
    autoRenew: user?.billing?.autoRenew !== false,
  });

  const setB = (k) => (e) => setBilling((prev) => ({ ...prev, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const priceFor = (p) => {
    if (p.pricePkr === 0) return 'PKR 0';
    const amt = billing.cycle === 'yearly' ? p.pricePkr * 10 : p.pricePkr;
    return `PKR ${amt.toLocaleString()}`;
  };

  const selectPlan = async (plan) => {
    setErr('');
    setReceipt(null);
    if (plan.id === activePlan.id) return;
    if (plan.pricePkr === 0) {
      setBusy(true);
      try {
        const d = await api('/api/billing/plan', { method: 'POST', body: { plan: plan.id } });
        if (d.user) onUpdated(d.user);
        setConfirmPlan(null);
      } catch (e) {
        setErr(e.message);
      } finally {
        setBusy(false);
      }
      return;
    }
    setConfirmPlan(plan);
  };

  const activateDemoPlan = async (e) => {
    e.preventDefault();
    if (!confirmPlan) return;
    setErr('');
    setBusy(true);
    try {
      const d = await api('/api/billing/plan', {
        method: 'POST',
        body: { plan: confirmPlan.id, payment: { billing } },
      });
      if (d.user) onUpdated(d.user);
      setReceipt(d.receipt);
      setConfirmPlan(null);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setErr('');
    setSavedMsg('');
    setBusy(true);
    try {
      const d = await api('/api/billing/settings', { method: 'POST', body: billing });
      if (d.user) onUpdated(d.user);
      setSavedMsg('Billing settings saved.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const unsubscribe = async () => {
    setErr('');
    setSavedMsg('');
    setBusy(true);
    try {
      const nextBilling = { ...billing, autoRenew: false };
      setBilling(nextBilling);
      const d = await api('/api/billing/plan', { method: 'POST', body: { plan: 'free', payment: { billing: nextBilling } } });
      if (d.user) onUpdated(d.user);
      setSavedMsg('Subscription cancelled. You are now on Homeowner Free.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const invoices = user?.invoices || (user?.lastPayment ? [user.lastPayment] : []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-line bg-paper text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setTab('plans'); setConfirmPlan(null); setReceipt(null); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${tab === 'plans' ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
            >
              Plans &amp; Usage
            </button>
            <button
              type="button"
              onClick={() => { setTab('settings'); setConfirmPlan(null); setReceipt(null); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${tab === 'settings' ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
            >
              Billing Settings
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-muted sm:inline">
              Demo Billing · No Provider
            </span>
            <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* TAB 1: PLANS & DIRECT DEMO CONFIRM */}
        {tab === 'plans' && !confirmPlan && !receipt && (
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-muted">
                This month: <b className="text-ink">{user.usage?.designs || 0}</b> designs ·{' '}
                <b className="text-ink">{user.usage?.edits || 0}</b> AI edits ·{' '}
                <b className="text-ink">{user.usage?.renders || 0}</b> renders
              </div>
              <div className="inline-flex rounded-lg border border-line bg-panel p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setBilling((b) => ({ ...b, cycle: 'monthly' }))}
                  className={`rounded-md px-2.5 py-1 transition ${billing.cycle === 'monthly' ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBilling((b) => ({ ...b, cycle: 'yearly' }))}
                  className={`rounded-md px-2.5 py-1 transition ${billing.cycle === 'yearly' ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
                >
                  Yearly (2 mo free)
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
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
                      <span className="text-2xl font-extrabold tracking-tight">{priceFor(p)}</span>
                      <span className="text-xs font-semibold text-muted">
                        {p.pricePkr === 0 ? '/mo' : billing.cycle === 'yearly' ? '/yr' : '/mo'}
                      </span>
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
                      {isCurrent ? 'Current Plan' : p.pricePkr === 0 ? 'Switch to Free' : `Select ${p.tier}`}
                    </button>
                  </div>
                );
              })}
            </div>
            {err && <p className="mt-3 rounded-lg bg-brick-soft px-3 py-2 text-xs font-semibold text-brick">{err}</p>}
          </div>
        )}

        {/* DIRECT DEMO CONFIRMATION (NO PROVIDER) */}
        {tab === 'plans' && confirmPlan && (
          <form onSubmit={activateDemoPlan} className="grid gap-5 p-5 sm:p-6 md:grid-cols-[0.9fr_1.1fr]">
            <div className="flex flex-col justify-between rounded-2xl bg-ink p-5 text-white">
              <div>
                <span className="inline-block rounded bg-brick px-2 py-0.5 text-[10px] font-bold uppercase">
                  Direct Demo Activation
                </span>
                <h3 className="mt-3 text-xl font-extrabold">{confirmPlan.name}</h3>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">{priceFor(confirmPlan)}</span>
                  <span className="text-xs text-white/60">{billing.cycle === 'yearly' ? '/year' : '/month'}</span>
                </div>
                <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-xs text-white/80">
                  <div className="flex justify-between"><span>Monthly Designs</span><b className="text-white">{confirmPlan.limits.designs ?? 'Unlimited'}</b></div>
                  <div className="flex justify-between"><span>AI Live Edits</span><b className="text-white">{confirmPlan.limits.edits ?? 'Unlimited'}</b></div>
                  <div className="flex justify-between"><span>Photoreal Renders</span><b className="text-white">{confirmPlan.limits.renders ?? 'Unlimited'}</b></div>
                </div>
              </div>
              <p className="mt-5 text-[11px] text-white/55">
                Demo mode — activates instantly without an external payment gateway.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-panel p-5">
              <h4 className="text-sm font-extrabold">Confirm Billing Details</h4>
              <div className="mt-3 space-y-2.5">
                <label className="block">
                  <span className="label">Billing Name</span>
                  <input className="input mt-1 !py-2 !text-sm" value={billing.name} onChange={setB('name')} required />
                </label>
                <label className="block">
                  <span className="label">Billing Email</span>
                  <input className="input mt-1 !py-2 !text-sm" type="email" value={billing.email} onChange={setB('email')} required />
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="label">Company / Office</span>
                    <input className="input mt-1 !py-2 !text-sm" value={billing.company} onChange={setB('company')} placeholder="Optional" />
                  </label>
                  <label className="block">
                    <span className="label">City</span>
                    <input className="input mt-1 !py-2 !text-sm" value={billing.city} onChange={setB('city')} placeholder="e.g. Lahore" />
                  </label>
                </div>
              </div>
              {err && <p className="mt-3 rounded-lg bg-brick-soft px-3 py-2 text-xs font-semibold text-brick">{err}</p>}
              <div className="mt-5 flex gap-2">
                <button type="button" className="btn-ghost" onClick={() => setConfirmPlan(null)} disabled={busy}>← Back</button>
                <button type="submit" className="btn-primary flex-1" disabled={busy}>
                  {busy ? 'Activating…' : `Activate ${confirmPlan.tier} (Demo)`}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* RECEIPT */}
        {tab === 'plans' && receipt && (
          <div className="p-6">
            <div className="mx-auto max-w-md rounded-2xl border border-ok/30 bg-panel p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ok-soft text-lg font-extrabold text-ok">✓</div>
              <h3 className="mt-3 text-xl font-extrabold">{receipt.planName} Activated</h3>
              <div className="mt-4 space-y-2 rounded-xl border border-line bg-paper p-4 text-left text-xs">
                <div className="flex justify-between"><span className="text-muted">Receipt</span><b className="font-mono">{receipt.id}</b></div>
                <div className="flex justify-between"><span className="text-muted">Amount</span><b>PKR {receipt.amountPkr.toLocaleString()} ({receipt.cycle})</b></div>
                <div className="flex justify-between"><span className="text-muted">Mode</span><b className="text-ok">{receipt.method}</b></div>
              </div>
              <button type="button" className="btn-primary mt-5 w-full" onClick={onClose}>Done</button>
            </div>
          </div>
        )}

        {/* TAB 2: BILLING SETTINGS + HISTORY */}
        {tab === 'settings' && (
          <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-2">
            <form onSubmit={saveSettings} className="rounded-2xl border border-line bg-panel p-5">
              <h3 className="text-base font-extrabold">Billing Profile</h3>
              <div className="mt-3 space-y-3">
                <label className="block">
                  <span className="label">Full Name</span>
                  <input className="input mt-1 !py-2 !text-sm" value={billing.name} onChange={setB('name')} required />
                </label>
                <label className="block">
                  <span className="label">Billing Email</span>
                  <input className="input mt-1 !py-2 !text-sm" type="email" value={billing.email} onChange={setB('email')} required />
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="label">Company</span>
                    <input className="input mt-1 !py-2 !text-sm" value={billing.company} onChange={setB('company')} placeholder="Optional" />
                  </label>
                  <label className="block">
                    <span className="label">City</span>
                    <input className="input mt-1 !py-2 !text-sm" value={billing.city} onChange={setB('city')} placeholder="e.g. Islamabad" />
                  </label>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2.5 text-xs">
                  <span className="font-semibold">Billing Cycle</span>
                  <select className="rounded border border-line bg-panel px-2 py-1 font-semibold" value={billing.cycle} onChange={setB('cycle')}>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly (2 mo free)</option>
                  </select>
                </div>
                <label className="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2.5 text-xs">
                  <span className="font-semibold">Auto-renew plan (demo)</span>
                  <input type="checkbox" checked={billing.autoRenew} onChange={setB('autoRenew')} className="h-4 w-4 accent-brick" />
                </label>
              </div>
              {err && <p className="mt-3 rounded-lg bg-brick-soft px-3 py-2 text-xs font-semibold text-brick">{err}</p>}
              {savedMsg && <p className="mt-3 rounded-lg bg-ok-soft px-3 py-2 text-xs font-semibold text-ok">{savedMsg}</p>}
              <button type="submit" className="btn-primary mt-4 w-full" disabled={busy}>
                {busy ? 'Saving…' : 'Save Billing Settings'}
              </button>
            </form>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-panel p-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold">Subscription &amp; Invoices</h3>
                  <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[11px] font-bold text-ok">{activePlan.name}</span>
                </div>

                {activePlan.id !== 'free' && (
                  <div className="mt-3 rounded-xl border border-brick/30 bg-brick-soft/60 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <b className="block text-ink">Active Paid Plan</b>
                        <span className="text-muted">Cancel anytime — switches back to Free immediately.</span>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={unsubscribe}
                        className="shrink-0 rounded-lg border border-brick bg-panel px-3 py-1.5 font-bold text-brick hover:bg-brick hover:text-white transition"
                      >
                        Unsubscribe
                      </button>
                    </div>
                  </div>
                )}

                {!invoices.length ? (
                  <p className="mt-4 rounded-xl border border-line bg-paper p-4 text-xs text-muted">
                    No paid invoices yet. Upgrade to Builder Pro or Society Studio in the Plans tab to generate a demo receipt.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-xs">
                    {invoices.map((inv) => (
                      <li key={inv.id} className="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2.5">
                        <div>
                          <b className="block text-ink">{inv.planName}</b>
                          <span className="font-mono text-[11px] text-muted">{inv.id} · {new Date(inv.at).toLocaleDateString()}</span>
                        </div>
                        <div className="text-right">
                          <b className="block text-ink">PKR {inv.amountPkr.toLocaleString()}</b>
                          <span className="text-[11px] font-semibold text-ok">Demo Paid</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center gap-3 border-t border-line pt-3 text-[11px] text-muted">
                <button type="button" className="underline hover:text-ink" onClick={() => setLegalDoc('privacy')}>Privacy Policy</button>
                <span>·</span>
                <button type="button" className="underline hover:text-ink" onClick={() => setLegalDoc('terms')}>Terms &amp; Conditions</button>
              </div>
            </div>
          </div>
        )}
      </div>
      {legalDoc && <LegalModal doc={legalDoc} onSwitch={setLegalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
