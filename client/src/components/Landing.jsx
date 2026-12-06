import { useEffect, useRef, useState, useCallback } from 'react';
import { Logo } from '../App.jsx';
import ScrollHouse3D from './ScrollHouse3D.jsx';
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
  ['1–3 weeks', 'from brief to the first concept, before a single revision'],
  ['Every change = another round trip', 'a new room, a wider bedroom, a shifted stair, and the file goes back'],
  ['Buyers can’t read a sketch', 'a line drawing on paper does not sell a house to a family'],
  ['Generic AI draws impossible houses', 'doors into walls, dark bedrooms, stairs that go nowhere'],
];

const PAYS = [
  ['Days saved per house', 'One concept, checked, in about a minute. The slow drafting disappears, so a builder can quote more jobs with the same team.'],
  ['A sale closed in one sitting', 'Show three layouts, a front elevation and a 3D model at the first buyer meeting — and edit them live in plain words.'],
  ['Revisions that cost nothing', '“Bedroom 2, 3 ft wider.” The engine rebuilds, rechecks and keeps the old version. No new drafting fee, no wait.'],
  ['CAD files when you need them', 'DXF, PDF, SVG and OBJ export is the paid part an architect or authority submission actually needs.'],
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
  ['Interview', 'The AI architect asks one question at a time in English, اردو or Roman Urdu.'],
  ['Pakistani rules', 'Setbacks, heights and room programmes for your authority.'],
  ['3 concepts', 'Three different strategies for your plot, drafted as layout scripts.'],
  ['Checked by code', 'A geometry engine verifies and repairs every door, room and stair.'],
  ['See & change', 'Plan, elevation, 3D, render, cost. Edit in plain words.'],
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
              <p className="kicker text-brick">What you get</p>
              <h2 className="q-title mt-2">One design. Five views.</h2>
            </div>
            <p className="dot-label tick-num">{String(index + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}</p>
          </div>

          <div className="stage" aria-live="polite">
            {SLIDES.map((s, i) => (
              <div className="slide" key={s.img} ref={(el) => { slides.current[i] = el; }}>
                <div className="slide-card">
                  <span className="slide-tag">{s.tag}</span>
                  <div className="slide-img">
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <a href="#top" aria-label="Pakland.ai home"><Logo /></a>
          <nav className="flex items-center gap-1 text-sm">
            <a href="#who" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink sm:inline">Customer</a>
            <a href="#problem" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink sm:inline">Problem</a>
            <a href="#pay" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink md:inline">Why pay</a>
            <a href="#better" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink md:inline">Better</a>
            <a href="#pricing" className="nav-link hidden px-3 py-1.5 text-muted hover:text-ink sm:inline">Pricing</a>
            <button className="btn-ghost py-1.5!" onClick={onLogin}>Log in</button>
            <button className="btn-primary py-1.5!" onClick={() => onStart('free')}>Get started</button>
          </nav>
        </div>
      </header>

      {/* ------------------------------------------------------------ hero */}
      <section id="top" className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="blob blob-a" />
          <div className="blob blob-b" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pt-12 pb-14 lg:grid-cols-[1.02fr_1fr] lg:gap-10 lg:pt-16 lg:pb-20">
          <div>
            <span className={`hero-fade badge-live inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${health?.ai ? 'bg-ok-soft text-ok' : 'bg-brick-soft text-brick'}`}>
              {health?.ai ? 'Live · AI architect online' : 'Live demo · templates on standby'}
            </span>

            <h1 className="hero-title mt-5 text-[clamp(2.3rem,5.6vw,4.05rem)] leading-[1.02] font-extrabold tracking-[-0.035em]">
              <span className="hero-line"><span>Design the</span></span>
              <span className="hero-line"><span className="text-brick">ghar you can</span></span>
              <span className="hero-line"><span>actually build.</span></span>
            </h1>

            <p className="hero-fade mt-6 max-w-xl text-lg leading-relaxed text-muted" data-d="1">
              An AI architect for Pakistan. Describe your plot in English, اردو or Roman Urdu and
              get three designs, a 3D model and a cost estimate in about a minute. Every plan is
              checked by code <span className="font-semibold text-ink">before you see it.</span>
            </p>

            <div className="hero-fade mt-7 flex flex-wrap items-center gap-3" data-d="2">
              <button className="btn-primary px-6! py-3! text-base" onClick={() => onStart('free')}>Start designing, free</button>
              <a href="#who" className="btn-ghost px-5! py-3! text-base">Why we built it ↓</a>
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
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div data-reveal>
              <p className="kicker text-brick">01 — Who is your customer?</p>
              <h2 className="q-title mt-3">Who is your customer?</h2>
            </div>
            <p className="answer-lede text-muted lg:pb-2" data-reveal data-delay="1">
              <span className="font-semibold text-ink">Small builders, plot dealers and society sales offices —
              plus families sitting on a 5 to 20 marla plot.</span> Not big architecture firms. People who
              design the same houses again and again, and have to sell them in one meeting.
            </p>
          </div>

          <div className="deck mt-9">
            {CUSTOMERS.map((c, i) => (
              <article key={c.who} className="deck-card" data-reveal data-delay={String(i + 1)}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--gx', `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty('--gy', `${e.clientY - r.top}px`);
                }}>
                <span className="deck-ico"><Icon name={c.icon} /></span>
                <p className="text-[11px] font-bold tracking-widest text-brick uppercase">{c.tag}</p>
                <h3 className="mt-1 text-lg leading-tight font-extrabold">{c.who}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{c.body}</p>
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
              <p className="kicker text-[#ff9f7c]" data-reveal>02 — What painful problem do they have today?</p>
              <h2 className="q-title mt-3 text-white" data-reveal data-delay="1">
                One concept.<br />Two weeks.<br /><span className="text-white/45">And already out of date.</span>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/65" data-reveal data-delay="2">
                A first concept takes one to three weeks and an architect fee. Every change is another round trip.
                Builders redraw the same plans by hand, and a buyer staring at a sketch cannot picture a home.
              </p>

              <div className="mt-8 max-w-md space-y-4" data-reveal data-delay="3">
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
                  <p className="mt-1.5 text-sm text-white/60">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Q3 why pay */}
      <section id="pay" className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="max-w-3xl">
            <p className="kicker text-brick" data-reveal>03 — Why would they pay for your solution?</p>
            <h2 className="q-title mt-3" data-reveal data-delay="1">It pays for itself in one meeting.</h2>
            <p className="answer-lede mt-4 text-muted" data-reveal data-delay="2">
              Not a prettier picture. Time the builder was going to spend anyway, and a buyer who
              decides in the room instead of going home to think about it.
            </p>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PAYS.map(([t, d], i) => (
              <div key={t} className="card p-5" data-reveal data-delay={String((i % 4) + 1)}>
                <span className="text-xs font-extrabold text-brick tick-num">0{i + 1}</span>
                <h3 className="mt-2 text-base leading-snug font-extrabold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 rounded-2xl border border-line bg-panel p-5 sm:grid-cols-3 sm:items-center" data-reveal>
            {[['Monthly', 'Unlimited concepts + CAD export for builders & dealers'],
              ['Per design', 'One design, three revisions, for homeowners'],
              ['Export', 'DXF · PDF · SVG · OBJ — what submission needs']].map(([t, d]) => (
              <div key={t} className="border-l-2 border-brick/40 pl-3">
                <p className="text-[11px] font-bold tracking-widest text-muted uppercase">{t}</p>
                <p className="mt-1 text-sm font-semibold">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Q4 better */}
      <section id="better" className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="max-w-3xl">
            <p className="kicker text-brick" data-reveal>04 — How is it better than what they use now?</p>
            <h2 className="q-title mt-3" data-reveal data-delay="1">
              The AI never draws.<br /><span className="text-brick">Code checks it.</span>
            </h2>
            <p className="answer-lede mt-4 text-muted" data-reveal data-delay="2">
              That one decision is the whole difference. Every other tool — a drafter, a chatbot, an
              image generator — hands you something nobody verified.
            </p>
          </div>

          <div className="vs-grid mt-9">
            <div className="vs-card vs-bad" data-reveal>
              <p className="text-[11px] font-bold tracking-widest text-muted uppercase">What they use now</p>
              <h3 className="mt-1 text-xl font-extrabold">Sketch, chat or AI image</h3>
              <div className="mt-3">
                {[['Hand drafting takes 1–3 weeks per revision.'],
                  ['AI images give you a pretty house that cannot be built.'],
                  ['Doors land in walls, bedrooms end up with no window.'],
                  ['Plan, elevation and 3D are drawn separately, so they disagree.'],
                  ['No room counts, no cost, no CAD file you can submit.']].map(([t]) => (
                  <div className="vs-row" key={t}><span className="mark no">✕</span><span className="strike">{t}</span></div>
                ))}
              </div>
            </div>

            <div className="vs-card vs-good" data-reveal data-delay="1">
              <p className="text-[11px] font-bold tracking-widest text-[#ff9f7c] uppercase">With Pakland.ai</p>
              <h3 className="mt-1 text-xl font-extrabold">Checked, then shown</h3>
              <div className="mt-3">
                {[['One checked concept in about a minute, edited live in plain words.'],
                  ['The AI writes a layout script — geometry code builds the house.'],
                  ['Every door, window, stair and room count is verified before you see it.'],
                  ['Plan, elevation, 3D and cost all come from the same checked model.'],
                  ['DXF, PDF, SVG, OBJ export plus a PKR cost estimate.']].map(([t]) => (
                  <div className="vs-row" key={t}><span className="mark yes">✓</span><span className="text-white/85">{t}</span></div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2" data-reveal>
            {BETTER.map(([t, d]) => (
              <div key={t} className="rounded-xl border border-line bg-paper p-4">
                <p className="flex items-center gap-2 text-sm font-extrabold"><span className="text-ok">✓</span>{t}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ 3D gallery */}
      <Gallery />

      {/* ------------------------------------------------------------ how + checks */}
      <section id="how" className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div data-reveal>
              <p className="kicker text-brick">Under the hood</p>
              <h2 className="q-title mt-2">Brief in. Checked design out.</h2>
            </div>
            <p className="max-w-sm text-sm text-muted" data-reveal data-delay="1">
              Five steps, no black box: every drawing is made from one model that already passed.
            </p>
          </div>

          <ol className="rail mt-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} className={`rail-step ${i === 3 ? 'hot' : ''}`} data-reveal data-delay={String(i + 1)}>
                <div className="flex items-center gap-2">
                  <span className="dot" />
                  <span className="text-xs font-extrabold tick-num opacity-60">0{i + 1}</span>
                </div>
                <b className="mt-2 block text-sm">{t}</b>
                <p className={`mt-1 text-xs leading-relaxed ${i === 3 ? 'text-white/65' : 'text-muted'}`}>{d}</p>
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

          <p className="mt-4 text-xs text-muted" data-reveal>
            Honest scope: software CAD checking, not a structural certificate. A licensed architect and engineer
            still sign the final drawings — Pakland.ai shortens the way to the first good concept.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------ pricing (Free -> Tier 3) */}
      <section id="pricing" className="border-b border-line bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl" data-reveal>
              <p className="kicker text-brick">Transparent Pricing · Free to Tier 3</p>
              <h2 className="q-title mt-2">All features unlocked in Free.<br /><span className="text-muted">Only usage scales.</span></h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Grounded in real Gemini token rates (~PKR 15 per 3-concept checked house). Free users get 2D SVG, 3D viewer, live edits, cost estimates, DXF export, and photoreal renders with a monthly usage limit.
              </p>
            </div>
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

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                <p className="mt-1 text-xs text-muted">{p.tagline}</p>

                <div className="mt-4 flex items-baseline gap-1">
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

                <ul className="mt-4 flex-1 space-y-2 text-xs text-ink/85">
                  {p.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span className="font-bold text-ok">✓</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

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
            <p className="kicker text-[#ff9f7c]">Start now</p>
            <h2 className="cta-title mt-3">Checked <span className="shine">before</span> you see it.</h2>
            <p className="mt-3 max-w-md text-white/65">
              Type one line about your plot. See three checked layouts in about a minute — free.
            </p>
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
          <span>Typical bylaw figures — confirm with your authority before approval.</span>
        </div>
      </footer>
    </div>
  );
}
