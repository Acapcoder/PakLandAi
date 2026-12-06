// Shared pricing tiers & monthly usage limits for Pakland.ai.
// Grounded in real Gemini 2.5 Flash token economics (~PKR 15 / $0.05 per 3-concept house design).
// Free tier unlocks ALL product features (2D SVG, 3D viewer, live edits, cost, DXF, photoreal render)
// with a monthly usage cap; paid tiers (Tier 1 -> Tier 3) scale monthly quotas and team capacity.

export const PLANS = [
  {
    id: 'free',
    tier: 'Free',
    name: 'Homeowner Free',
    tagline: 'For families planning a 3–20 marla plot — all features unlocked.',
    pricePkr: 0,
    priceUsd: 0,
    period: '/month',
    badge: 'All Features Included',
    limits: { designs: 3, edits: 10, renders: 2 },
    highlights: [
      '3 checked house designs / month (3 concepts each)',
      '10 AI live edits / month (+ unlimited instant resizes)',
      '2 photoreal AI renders / month',
      'Full 2D SVG, 3D Three.js viewer, cost & DXF CAD export',
    ],
  },
  {
    id: 'tier2',
    tier: 'Pro',
    name: 'Builder Pro',
    tagline: 'For small builders, contractors & plot dealers closing deals live.',
    pricePkr: 4900,
    priceUsd: 18,
    period: '/month',
    badge: 'Most Popular',
    featured: true,
    limits: { designs: 75, edits: 300, renders: 60 },
    highlights: [
      '75 checked house designs / month',
      '300 AI live edits / month',
      '60 photoreal AI renders / month',
      'All features + client project library & priority queue',
    ],
  },
  {
    id: 'tier3',
    tier: 'Studio',
    name: 'Society Studio',
    tagline: 'For housing-society sales offices & design firms.',
    pricePkr: 14900,
    priceUsd: 55,
    period: '/month',
    badge: 'Unlimited Scale',
    limits: { designs: null, edits: null, renders: null }, // null = unlimited
    highlights: [
      'Unlimited checked house designs / month',
      'Unlimited AI live edits & photoreal renders',
      'Multi-seat sales office workflow',
      'All features + custom society setback presets (DHA/Bahria/LDA/CDA)',
    ],
  },
];

export const PLAN_MAP = Object.fromEntries(PLANS.map((p) => [p.id, p]));
export const getPlan = (id) => PLAN_MAP[id] || PLAN_MAP.free;

export const currentMonth = () => new Date().toISOString().slice(0, 7);

export function normalizeUsage(u) {
  const m = currentMonth();
  if (!u || u.month !== m) return { month: m, designs: 0, edits: 0, renders: 0 };
  return { month: m, designs: +u.designs || 0, edits: +u.edits || 0, renders: +u.renders || 0 };
}

export function remainingFor(planId, usage, kind) {
  const limit = getPlan(planId).limits[kind];
  if (limit == null) return Infinity;
  return Math.max(0, limit - (normalizeUsage(usage)[kind] || 0));
}
