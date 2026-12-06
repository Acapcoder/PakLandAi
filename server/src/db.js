// Tiny store: users, sessions, projects. Locally a JSON file; on Vercel an Upstash Redis key
// (KV_REST_API_URL / KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getPlan, normalizeUsage, remainingFor, PLAN_MAP } from '../../shared/plans.js';

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = process.env.PAKLAND_DB_KEY || 'pakland:db';
const useRedis = Boolean(REDIS_URL && REDIS_TOKEN);
const onVercel = Boolean(process.env.VERCEL);

// File fallback: the repo folder locally, /tmp on Vercel (temporary, lost on cold start).
const dir = onVercel ? '/tmp/pakland' : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const file = path.join(dir, 'db.json');
try { fs.mkdirSync(dir, { recursive: true }); } catch {}

let db = { users: [], sessions: {}, projects: [] };
if (!useRedis) try { db = { ...db, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}

const redis = async (cmd) => {
  const r = await fetch(REDIS_URL, { method: 'POST', headers: { authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || `Redis HTTP ${r.status}`);
  return j.result;
};

let pending = Promise.resolve();
const save = () => {
  const snapshot = JSON.stringify(db);
  if (useRedis) pending = pending.catch(() => {}).then(() => redis(["SET", KEY, snapshot]));
  else fs.writeFileSync(file, snapshot);
};
// Called before each request: pull the latest copy so every serverless instance sees the same data.
export async function ready() {
  if (!useRedis) return;
  await pending.catch(() => {});
  const raw = await redis(['GET', KEY]);
  if (raw) db = { users: [], sessions: {}, projects: [], ...JSON.parse(raw) };
}
export const flush = () => pending;
export const mode = () => (useRedis ? 'redis' : onVercel ? 'temporary (/tmp): add Upstash Redis to keep accounts' : 'file');

const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const id = () => crypto.randomBytes(9).toString('base64url');
const pub = (u) => {
  const plan = getPlan(u.plan).id;
  const usage = normalizeUsage(u.usage);
  const billing = {
    name: u.billing?.name ?? u.name ?? '',
    company: u.billing?.company ?? u.company ?? '',
    email: u.billing?.email ?? u.email ?? '',
    city: u.billing?.city ?? '',
    cycle: u.billing?.cycle === 'yearly' ? 'yearly' : 'monthly',
    autoRenew: u.billing?.autoRenew !== false,
  };
  return {
    id: u.id, name: u.name, email: u.email, company: u.company,
    plan, usage, limits: getPlan(plan).limits,
    billing,
    lastPayment: u.lastPayment || null,
    invoices: (u.invoices || []).slice(0, 10),
  };
};

export function register({ name, email, password, company, plan }) {
  email = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email.');
  if (String(password || '').length < 6) throw new Error('Password needs at least 6 characters.');
  if (db.users.some((u) => u.email === email)) throw new Error('That email already has an account. Log in instead.');
  const salt = id();
  const chosenPlan = PLAN_MAP[plan] ? plan : 'free';
  const u = { id: id(), name: String(name || email.split('@')[0]).slice(0, 60), company: String(company || '').slice(0, 80), email, salt, hash: hash(password, salt), plan: chosenPlan, usage: normalizeUsage(null), created: Date.now() };
  db.users.push(u);
  return session(u);
}

export function login({ email, password }) {
  email = String(email || '').trim().toLowerCase();
  const u = db.users.find((x) => x.email === email);
  if (!u) throw new Error('Wrong email or password.');
  const a = Buffer.from(hash(String(password || ''), u.salt), 'hex'), b = Buffer.from(u.hash, 'hex');
  if (!crypto.timingSafeEqual(a, b)) throw new Error('Wrong email or password.');
  return session(u);
}

function session(u) {
  const token = crypto.randomBytes(24).toString('base64url');
  db.sessions[token] = { userId: u.id, at: Date.now() };
  save();
  return { token, user: pub(u) };
}

export function userFor(token) {
  const s = token && db.sessions[token];
  const u = s && db.users.find((x) => x.id === s.userId);
  return u ? pub(u) : null;
}

export function logout(token) { delete db.sessions[token]; save(); }

export function saveBillingSettings(uid, s = {}) {
  const u = db.users.find((x) => x.id === uid);
  if (!u) throw new Error('User not found.');
  u.billing = {
    name: String(s.name ?? u.billing?.name ?? u.name ?? '').slice(0, 80),
    company: String(s.company ?? u.billing?.company ?? u.company ?? '').slice(0, 100),
    email: String(s.email ?? u.billing?.email ?? u.email ?? '').slice(0, 120),
    city: String(s.city ?? u.billing?.city ?? '').slice(0, 60),
    cycle: s.cycle === 'yearly' ? 'yearly' : 'monthly',
    autoRenew: s.autoRenew !== false,
  };
  save();
  return pub(u);
}

export function setPlan(uid, planId, payment = null) {
  if (!PLAN_MAP[planId]) throw new Error('Unknown plan.');
  const u = db.users.find((x) => x.id === uid);
  if (!u) throw new Error('User not found.');
  if (payment?.billing) saveBillingSettings(uid, payment.billing);
  const target = getPlan(planId);
  const cycle = (payment?.billing?.cycle || u.billing?.cycle) === 'yearly' ? 'yearly' : 'monthly';
  u.plan = planId;
  u.usage = normalizeUsage(u.usage);
  let receipt = null;
  if (target.pricePkr > 0) {
    const amountPkr = cycle === 'yearly' ? Math.round(target.pricePkr * 10) : target.pricePkr;
    const amountUsd = cycle === 'yearly' ? Math.round(target.priceUsd * 10) : target.priceUsd;
    receipt = {
      id: `PKL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      plan: planId,
      planName: target.name,
      cycle,
      amountPkr,
      amountUsd,
      method: 'Direct Demo',
      at: Date.now(),
      demo: true,
    };
    u.lastPayment = receipt;
    u.invoices = [receipt, ...(u.invoices || [])].slice(0, 10);
  }
  save();
  return { user: pub(u), receipt };
}

export function checkQuota(uid, kind) {
  const u = db.users.find((x) => x.id === uid);
  if (!u) return { ok: false, error: 'Please log in.' };
  const plan = getPlan(u.plan);
  const rem = remainingFor(plan.id, u.usage, kind);
  if (rem <= 0) {
    const label = kind === 'designs' ? 'house designs' : kind === 'edits' ? 'AI edits' : 'photoreal renders';
    return { ok: false, error: `You’ve used all ${plan.limits[kind]} monthly ${label} on ${plan.name}. Upgrade your plan to continue.` };
  }
  return { ok: true, remaining: rem };
}

export function recordUsage(uid, kind) {
  const u = db.users.find((x) => x.id === uid);
  if (!u) return null;
  u.usage = normalizeUsage(u.usage);
  u.usage[kind] = (u.usage[kind] || 0) + 1;
  save();
  return pub(u);
}

const summary = (p) => ({ id: p.id, title: p.title, brief: p.brief, updated: p.updated, created: p.created, pass: p.pass, versions: (p.versions || []).length });
export const listProjects = (uid) => db.projects.filter((p) => p.userId === uid).sort((a, b) => b.updated - a.updated).map(summary);
export const getProject = (uid, pid) => db.projects.find((p) => p.userId === uid && p.id === pid) || null;

export function saveProject(uid, data, pid) {
  let p = pid && getProject(uid, pid);
  const fields = ['title', 'brief', 'req', 'candidates', 'bestId', 'review', 'versions', 'activeVersion', 'pass'];
  if (!p) {
    p = { id: id(), userId: uid, created: Date.now() };
    db.projects.push(p);
  }
  fields.forEach((f) => { if (data[f] !== undefined) p[f] = data[f]; });
  p.title = String(p.title || 'Untitled design').slice(0, 120);
  p.updated = Date.now();
  save();
  return summary(p);
}

export function deleteProject(uid, pid) {
  const n = db.projects.length;
  db.projects = db.projects.filter((p) => !(p.userId === uid && p.id === pid));
  save();
  return db.projects.length < n;
}
