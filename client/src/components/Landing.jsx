import { useEffect, useRef, useState, useCallback } from 'react';
import { Logo } from '../App.jsx';
import ScrollHouse3D from './ScrollHouse3D.jsx';
import LegalModal from './LegalModal.jsx';
import { PLANS } from '../../../shared/plans.js';
import '../landing.css';

/* ---------------------------------------------------------------------------
   The four founder questions, answered without the pitch deck.
   Customer → Pain → Why pay → Why better than today.
   Everything animates in 3D so the page feels like a model being turned.
--------------------------------------------------------------------------- */

const CUSTOMERS = [
  {
    icon: 'builder',
    who: 'Small builders & contractors',
    tag: '2–30 houses a year',
    body: 'They redraw the same 5, 10 and 20 marla plan by hand for every client, and every buyer asks for one more version before signing.',
    win: 'Three checked options at the first meeting.',
  },
  {
    icon: 'dealer',
    who: 'Plot dealers & society sales offices',
    tag: 'DHA · Bahria · LDA · CDA',
    body: 'A plot is hard to sell as an empty rectangle. Buyers want to see the house that fits on it — today, not after a week of waiting.',
    win: 'Sell the potential, on the spot.',
  },
  {
    icon: 'family',
    who: 'Families with a 5–20 marla plot',
    tag: 'Including overseas Pakistanis',
    body: 'They have a plot, a budget and a rough idea. They do not want to pay an architect just to find out if they like the shape of their own house.',
    win: 'A real design before spending a rupee.',
  },
];

const PAINS = [
  ['1–3 weeks', 'to get a first concept'],
  ['Slow revisions', 'every change = another round trip'],
  ['Unreadable sketches', 'buyers can’t picture 2D lines'],
  ['Costly, unbuildable AI', 'other AI tools burn tokens & draw doors in walls'],
];

const PAYS = [
  ['Days saved per house', 'Three checked concepts in ~1 minute.'],
  ['Close in one sitting', 'Show 2D, 3D & cost live at the first meeting.'],
  ['10× lower operating cost', 'Zero-AI geometry engine checks & edits locally.'],
  ['CAD-ready export', 'DXF, PDF, SVG & OBJ for authority sign-off.'],
];

const BETTER = [
  ['Checked before you see it', 'Gemini never draws. It writes a layout script; a geometry engine builds the house and checks every door, window, stair and room count. Failing designs go back for repair.'],
  ['One design, every view', 'The plan, the elevation, the 3D model and the cost estimate all come out of the same checked model, so they cannot disagree with each other.'],
  ['Edits that cannot break the house', '“Delete the drawing room, add a study” is applied as a line operation and rechecked. If it breaks the house, Pakland refuses it instead of drawing nonsense.'],
  ['Built for Pakistani plots', 'Marla sizes, setbacks, storey heights and room programmes for DHA, LDA, CDA, Bahria Town, SBCA and PNMC — in English, اردو or Roman Urdu.'],
];

const CHECKS = [
  'Doors on real shared walls', 'No walking through bedrooms', 'Daylight in every living room',
  'Minimum room sizes', 'Furniture clears door swings', 'Stairs stack floor to floor',
  'No floating upper floors', 'Your exact room counts', 'Attached baths per floor',
  'Car porch fits a car', 'Boundary wall + gate', 'Cost in PKR',
];

const STEPS = [
  ['Interview', 'English, اردو or Roman Urdu'],
  ['Pakistani rules', 'Setbacks & authority norms'],
  ['3 concepts', 'Parallel JSON layout scripts'],
  ['Checked by code', 'Geometry engine verifies all'],
  ['See & change', 'Plan, 3D, cost & live edits'],
];

const SLIDES = [
  { img: 'interview', tag: '01 · Brief', title: 'Ask, don’t guess', cap: '“do manzil, 5 kamre, 7 feet deewar”' },
  { img: 'plan', tag: '02 · Plan', title: 'Checked floor plan', cap: 'Furnished CAD, dimensions, every room' },
  { img: 'elevation', tag: '03 · Elevation', title: 'Front elevation', cap: 'Modern, Spanish, brick, jaali or glass' },
  { img: 'model3d', tag: '04 · 3D', title: 'Turn it, lift the roof', cap: 'Every floor, with furniture' },
  { img: 'render', tag: '05 · Render', title: 'Photoreal render', cap: 'The real massing, finished' },
];

const Icon = ({ name }) => {
  const c = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (name === 'builder') return (<svg {...c}><path d="M3 21h18M5 21V9l7-5 7 5v12" /><path d="M9 21v-6h6v6" /></svg>);
  if (name === 'dealer') return (<svg {...c}><path d="M3 8.5 12 3l9 5.5-9 5.5-9-5.5Z" /><path d="M3 15.5 12 21l9-5.5" /><path d="M3 12 12 17.5 21 12" /></svg>);
  if (name === 'family') return (<svg {...c}><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.6A5.4 5.4 0 0 1 9 13h.5" /><circle cx="17" cy="10" r="2.4" /><path d="M14 20v-1.2a4 4 0 0 1 4-4h.2a3.8 3.8 0 0 1 3.8 3.8V20" /></svg>);
  return null;
};

/* ---------------------------------------------------------------- hooks */
function useReveal() {
  useEffect(() => {
    const nodes = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.14 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
}

function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return p;
}

/* ---------------------------------------------------------------- 3D deck gallery */
function Gallery() {
  const wrap = useRef(null);
  const slides = useRef([]);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);

  const paint = useCallback((idx) => {
    const nodes = slides.current.filter(Boolean);
    nodes.forEach((el, i) => {
      const off = i - idx;
      const abs = Math.abs(off);
      const x = off * 33;                    // % of own width: ring, so neighbours tuck behind
      const z = -abs * 270;
      const ry = Math.max(-1, Math.min(1, -off)) * 32;
      const sc = 1 - Math.min(abs, 3) * 0.12;
      el.style.transform =
        `translate3d(calc(-50% + ${x}%), 0, ${z}px) rotateY(${ry}deg) scale(${sc})`;
      el.style.opacity = abs > 2.05 ? '0' : String(Math.max(0, 1 - abs * 0.28));
      el.style.zIndex = String(10 - Math.round(abs));
      el.style.pointerEvents = abs < 0.5 ? 'auto' : 'none';
    });
    if (indexRef.current !== Math.round(idx)) {
      indexRef.current = Math.round(idx);
      setIndex(indexRef.current);
    }
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { paint(0); return; }
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const travel = el.offsetHeight - window.innerHeight;
      const raw = travel > 0 ? (-rect.top) / travel : 0;
      const clamped = Math.min(1, Math.max(0, raw));
      paint(clamped * (SLIDES.length - 1));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [paint]);

  const jump = (i) => {
    const el = wrap.current;
    if (!el) return;
    const travel = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / (SLIDES.length - 1)) * travel, behavior: 'smooth' });
  };

  return (
    <div className="gallery-wrap" ref={wrap}>
      <div className="gallery-sticky">
        <div className="mx-auto w-full max-w-6xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="q-title">One design. Five views.</h2>
            </div>
            <p className="dot-label tick-num">{String(index + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}</p>
          </div>

          <div className="stage" aria-live="polite">
            {SLIDES.map((s, i) => (
              <div className="slide" key={s.img} ref={(el) => { slides.current[i] = el; }}>
                <div className="slide-card">
                  <span className="slide-tag">{s.tag}</span>
                  <div className={`slide-img${s.img === 'plan' ? ' fit-contain' : ''}`}>
                    <img src={`/landing/${s.img}.webp`} alt={s.title} loading={i > 1 ? 'lazy' : 'eager'} decoding="async" />
                  </div>
                  <div className="slide-cap">
                    <b>{s.title}</b>
                    <span>{s.cap}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="dots">
            {SLIDES.map((s, i) => (
              <button key={s.img} aria-current={i === index} aria-label={s.title} onClick={() => jump(i)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- page */
export default function Landing({ onStart, onLogin, health }) {
  const progress = useScrollProgress();
  const sceneRef = useRef(null);
  const cta = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [currency, setCurrency] = useState('PKR');
  const [legalDoc, setLegalDoc] = useState(null);
  const formatPrice = (p) => (p.pricePkr === 0 ? (currency === 'PKR' ? 'PKR 0' : '$0') : currency === 'PKR' ? `PKR ${p.pricePkr.toLocaleString()}` : `$${p.priceUsd}`);
  useReveal();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // pointer tilt on the hero 3D scene + cursor light on the CTA
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    let raf = 0, mx = 0, my = 0;
    const apply = () => {
      raf = 0;
      scene.style.setProperty('--mx', mx.toFixed(3));
      scene.style.setProperty('--my', my.toFixed(3));
    };
    const move = (e) => {
      const r = scene.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const leave = () => { mx = 0; my = 0; if (!raf) raf = requestAnimationFrame(apply); };
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerleave', leave);
    return () => { scene.removeEventListener('pointermove', move); scene.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const el = cta.current;
    if (!el) return;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--cx', `${e.clientX - r.left}px`);
      el.style.setProperty('--cy', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', move);
    return () => el.removeEventListener('pointermove', move);
  }, []);

  return (
    <div className="landing min-h-full">
      <div className="scroll-top" aria-hidden="true"><i style={{ '--sp': `${(progress * 100).toFixed(2)}%` }} /></div>

      {/* ------------------------------------------------------------ nav */}
      <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <a href="#top" aria-label="Pakland.ai home" className="shrink-0"><Logo /></a>
          <nav className="flex items-center gap-1 text-sm">
            <a href="#who" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink md:inline">Who needs it</a>
            <a href="#problem" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink md:inline">The problem</a>
            <a href="#pay" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink lg:inline">Why Pakland</a>
            <a href="#better" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink lg:inline">Compare</a>
            <a href="#pricing" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink sm:inline">Pricing</a>
            <button className="btn-ghost px-2.5! py-1.5! text-xs sm:px-4! sm:text-sm" onClick={onLogin}>Log in</button>
            <button className="btn-primary px-3! py-1.5! text-xs sm:px-4! sm:text-sm" onClick={() => onStart('free')}>Start free</button>
          </nav>
        </div>
      </header>

      {/* ------------------------------------------------------------ hero */}
      <section id="top" className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="blob blob-a" />
          <div className="blob blob-b" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-7 px-4 pt-8 pb-10 sm:px-5 lg:grid-cols-[1.02fr_1fr] lg:gap-10 lg:pt-16 lg:pb-20">
          <div>
            <h1 className="hero-title text-[clamp(2.3rem,5.6vw,4.05rem)] leading-[1.02] font-extrabold tracking-[-0.035em]">
              <span className="hero-line"><span>Plan your build</span></span>
              <span className="hero-line"><span className="text-brick">before the first</span></span>
              <span className="hero-line"><span>brick is laid.</span></span>
            </h1>

            <p className="hero-fade mt-5 max-w-md text-base leading-relaxed text-muted" data-d="1">
              Code-checked 2D plans, 3D models &amp; PKR cost estimates in ~1 minute.
            </p>

            <div className="hero-fade mt-7 flex flex-wrap items-center gap-3" data-d="2">
              <button className="btn-primary px-6! py-3! text-base" onClick={() => onStart('free')}>Start designing, free</button>
              <a href="#who" className="btn-ghost px-5! py-3! text-base">See how it works ↓</a>
            </div>

            <dl className="hero-fade mt-10 grid max-w-md grid-cols-3 gap-4" data-d="3">
              {[['~1 min', 'to 3 checked designs'], ['6+', 'building types'], ['3', 'languages']].map(([a, b]) => (
                <div key={b}>
                  <dt className="text-2xl font-extrabold tick-num">{a}</dt>
                  <dd className="text-xs text-muted">{b}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Live Interactive Three.js 3D House in Hero */}
          <div className="hero-fade" data-d="2">
            <ScrollHouse3D progress={progress} />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Q1 customer */}
      <section id="who" className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <h2 className="q-title" data-reveal>Who Needs PakLand</h2>

          <div className="deck mt-8">
            {CUSTOMERS.map((c, i) => (
              <article key={c.who} className="deck-card" data-reveal data-delay={String(i + 1)}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--gx', `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty('--gy', `${e.clientY - r.top}px`);
                }}>
                <span className="deck-ico"><Icon name={c.icon} /></span>
                <h3 className="text-lg leading-tight font-extrabold">{c.who}</h3>
                <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-sm font-semibold text-ok">
                  <span>→</span>{c.win}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Q2 problem */}
      <section id="problem" className="ink-panel">
        <div className="relative mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <h2 className="q-title text-white" data-reveal data-delay="1">
                Why traditional planning<br /><span className="text-white/50">slows every project down</span>
              </h2>

              <div className="mt-8 max-w-md space-y-4" data-reveal data-delay="2">
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs text-white/55">
                    <span className="font-semibold">Today · hand drafting</span><span className="tick-num">1–3 weeks</span>
                  </div>
                  <div className="meter meter-old"><i style={{ width: '100%' }} /></div>
                </div>
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs text-white/55">
                    <span className="font-semibold">Pakland.ai</span><span className="tick-num text-[#ff9f7c]">~1 minute</span>
                  </div>
                  <div className="meter meter-new"><i style={{ width: '11%' }} /></div>
                </div>
              </div>
            </div>

            <ul className="space-y-3">
              {PAINS.map(([stat, text], i) => (
                <li key={stat} className="pain-stat" data-reveal data-delay={String(i + 1)}>
                  <b>{stat}</b>
                  <p className="mt-1 text-sm text-white/60">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Q3 why pay */}
      <section id="pay" className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <h2 className="q-title" data-reveal>Why builders choose PakLand</h2>

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PAYS.map(([t, d], i) => (
              <div key={t} className="card p-5" data-reveal data-delay={String((i % 4) + 1)}>
                <span className="text-xs font-extrabold text-brick tick-num">0{i + 1}</span>
                <h3 className="mt-2 text-base leading-snug font-extrabold">{t}</h3>
                <p className="mt-1.5 text-sm text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Q4 better */}
      <section id="better" className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <h2 className="q-title" data-reveal>
            PakLand vs.<br /><span className="text-brick">what you use today</span>
          </h2>

          <div className="vs-grid mt-8">
            <div className="vs-card vs-bad" data-reveal>
              <h3 className="text-xl font-extrabold">Other AI tools &amp; draftsmen</h3>
              <div className="mt-3">
                {[['1–3 weeks per revision by hand'],
                  ['Heavy AI tools burn tokens on every retry'],
                  ['High total cost of operation & per-edit fees'],
                  ['Doors in walls, dark rooms, out-of-sync 3D'],
                  ['No Pakistani marla rules or CAD file']].map(([t]) => (
                  <div className="vs-row" key={t}><span className="mark no">✕</span><span className="strike">{t}</span></div>
                ))}
              </div>
            </div>

            <div className="vs-card vs-good" data-reveal data-delay="1">
              <h3 className="text-xl font-extrabold">With Pakland.ai</h3>
              <div className="mt-3">
                {[['3 checked concepts in ~1 minute'],
                  ['Geometry engine cuts total cost of operation 10×'],
                  ['Code auto-fixes & simple edits run at 0 AI tokens'],
                  ['2D, 3D, elevation & PKR cost from 1 model'],
                  ['Built for Pakistani plots + DXF/PDF/OBJ export']].map(([t]) => (
                  <div className="vs-row" key={t}><span className="mark yes">✓</span><span className="text-white/85">{t}</span></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ 3D gallery */}
      <Gallery />

      {/* ------------------------------------------------------------ how + checks */}
      <section id="how" className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <h2 className="q-title" data-reveal>Brief in. Checked design out.</h2>

          <ol className="rail mt-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} className={`rail-step ${i === 3 ? 'hot' : ''}`} data-reveal data-delay={String(i + 1)}>
                <div className="flex items-center gap-2">
                  <span className="dot" />
                  <span className="text-xs font-extrabold tick-num opacity-60">0{i + 1}</span>
                </div>
                <b className="mt-2 block text-sm">{t}</b>
                <p className={`mt-1 text-xs ${i === 3 ? 'text-white/65' : 'text-muted'}`}>{d}</p>
              </li>
            ))}
          </ol>

          <div className="marquee mt-8" aria-label="Checks the geometry engine runs">
            <div className="marquee-track">
              {[...CHECKS, ...CHECKS].map((c, i) => (
                <span className="pill-check" key={`${c}-${i}`}>✓ {c}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ pricing (Free -> Tier 3) */}
      <section id="pricing" className="border-b border-line bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="q-title" data-reveal>
              All features unlocked in Free.<br /><span className="text-muted">Only usage scales.</span>
            </h2>
            <div className="inline-flex rounded-lg border border-line bg-panel p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setCurrency('PKR')}
                className={`rounded-md px-3 py-1.5 transition ${currency === 'PKR' ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
              >
                PKR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`rounded-md px-3 py-1.5 transition ${currency === 'USD' ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
              >
                USD
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.id}
                className={`flex flex-col rounded-2xl border p-5 transition ${
                  p.featured ? 'border-brick bg-panel ring-2 ring-brick/20' : 'border-line bg-panel'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-widest text-muted uppercase">{p.tier}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      p.featured ? 'bg-brick text-white' : p.id === 'free' ? 'bg-ok-soft text-ok' : 'bg-paper text-ink'
                    }`}
                  >
                    {p.badge}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-extrabold">{p.name}</h3>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold tracking-tight tick-num">{formatPrice(p)}</span>
                  <span className="text-xs font-semibold text-muted">{p.period}</span>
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
                  onClick={() => onStart(p.id)}
                  className={`mt-5 w-full ${p.featured ? 'btn-primary' : 'btn-dark'}`}
                >
                  {p.id === 'free' ? 'Start Free' : `Choose ${p.tier}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ cta */}
      <section className="cta" ref={cta}>
        <div className="cta-inner mx-auto flex max-w-6xl flex-col items-start justify-between gap-7 px-5 py-16 md:flex-row md:items-center lg:py-20">
          <div data-reveal>
            <h2 className="cta-title">Checked <span className="shine">before</span> you see it.</h2>
          </div>
          <div className="flex flex-wrap gap-3" data-reveal data-delay="1">
            <button className="btn-primary px-6! py-3.5! text-base" onClick={() => onStart('free')}>Design my building →</button>
            <button className="btn border! border-white/25! bg-transparent! px-5! py-3.5! text-base text-white hover:bg-white/10!" onClick={onLogin}>Log in</button>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} Pakland.ai</span>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="underline hover:text-ink" onClick={() => setLegalDoc('privacy')}>Privacy Policy</button>
            <button type="button" className="underline hover:text-ink" onClick={() => setLegalDoc('terms')}>Terms &amp; Conditions</button>
            <span>Typical bylaw figures — confirm with your authority before approval.</span>
          </div>
        </div>
      </footer>
      {legalDoc && <LegalModal doc={legalDoc} onSwitch={setLegalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
