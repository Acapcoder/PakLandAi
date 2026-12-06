import { Logo } from '../App.jsx';

// Public landing page: what Pakland.ai is, how it works, who it is for. "Get started" opens sign-up.
const STEPS = [
  ['Interview', 'The AI architect asks one question at a time: plot, society, floors, rooms, boundary wall, style.'],
  ['Pakistani rules', 'Setbacks, heights and building programmes for DHA, LDA, CDA, Bahria Town, SBCA, PNMC.'],
  ['3 concepts', 'Gemini plans three different strategies for your plot and drafts each as a layout script.'],
  ['Checked by code', 'A geometry engine checks every door, room, window and stair, and repairs what fails.'],
  ['See & change', 'Plans, elevation, 3D and a photoreal render. Change anything in plain words.'],
];
const VIEWS = [
  ['plan', 'Floor plans', 'Furnished CAD drawings with dimensions. Drag and zoom.'],
  ['elevation', 'Front elevation', 'Modern, Spanish, brick, jaali, classic or glass, with your boundary wall and gate.'],
  ['model3d', '3D model', 'Every floor with furniture. Turn it, lift the roof off.'],
  ['render', 'AI photoreal render', 'Gemini paints the real massing as a finished building on a Pakistani street.'],
];
const CHECKS = ['Doors on real shared walls', 'No walking through bedrooms', 'Daylight in every living room', 'Minimum room sizes', 'Furniture fits clear of doors', 'Stairs stack floor to floor', 'No floating upper floors', 'Your exact room counts'];

export default function Landing({ onStart, onLogin, health }) {
  return (
    <div className="min-h-full bg-paper text-ink">
      {/* nav */}
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo />
          <nav className="flex items-center gap-2 text-sm">
            <a href="#how" className="hidden px-3 py-1.5 text-muted hover:text-ink sm:inline">How it works</a>
            <a href="#views" className="hidden px-3 py-1.5 text-muted hover:text-ink sm:inline">What you get</a>
            <a href="#who" className="hidden px-3 py-1.5 text-muted hover:text-ink md:inline">Who it's for</a>
            <button className="btn-ghost !py-1.5" onClick={onLogin}>Log in</button>
            <button className="btn-primary !py-1.5" onClick={onStart}>Get started</button>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div>
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${health?.ai ? 'bg-ok-soft text-ok' : 'bg-brick-soft text-brick'}`}>
            {health?.ai ? 'Live · AI architect online' : 'Live demo'}
          </span>
          <h1 className="mt-4 text-4xl leading-[1.04] font-extrabold tracking-tight text-balance lg:text-6xl">
            Apna ghar imagine karein. <span className="text-brick">Get checked plans in a minute.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Pakland.ai is an AI architect for Pakistan. It interviews you in English, اردو or Roman Urdu, designs three options for your plot, and checks every plan with code before you see it.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button className="btn-primary !px-5 !py-3 text-base" onClick={onStart}>Start designing, free</button>
            <a href="#how" className="btn-ghost !px-5 !py-3 text-base">See how it works</a>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {[['~1 min', 'to 3 checked designs'], ['6+', 'building types'], ['3', 'languages']].map(([a, b]) => (
              <div key={b}><dt className="text-2xl font-extrabold">{a}</dt><dd className="text-xs text-muted">{b}</dd></div>
            ))}
          </dl>
        </div>
        <div className="relative">
          <img src="/landing/render.webp" alt="AI render of a hospital designed in Pakland.ai" className="w-full rounded-2xl border border-line shadow-xl" />
          <img src="/landing/interview.webp" alt="The interview agent replying in Roman Urdu" className="absolute -bottom-8 -left-6 hidden w-64 rounded-xl border border-line shadow-lg md:block" />
        </div>
      </section>

      {/* how */}
      <section id="how" className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <p className="text-sm font-bold tracking-widest text-brick">HOW IT WORKS</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">The AI never draws. It writes a plan, and code checks it.</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className={`rounded-xl border p-4 ${i === 3 ? 'border-ink bg-ink text-white' : 'border-line bg-paper'}`}>
                <span className={`text-xs font-bold ${i === 3 ? 'text-[#6fcf8b]' : 'text-brick'}`}>0{i + 1}</span>
                <b className="mt-1 block">{t}</b>
                <p className={`mt-1 text-sm ${i === 3 ? 'text-white/75' : 'text-muted'}`}>{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-2">
            {CHECKS.map((c) => <span key={c} className="rounded-full bg-ok-soft px-3 py-1 text-xs font-semibold text-ok">✓ {c}</span>)}
          </div>
        </div>
      </section>

      {/* views */}
      <section id="views" className="mx-auto max-w-6xl px-5 py-16">
        <p className="text-sm font-bold tracking-widest text-brick">WHAT YOU GET</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight">One checked design, every view</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VIEWS.map(([img, t, d]) => (
            <figure key={t} className="card overflow-hidden">
              <div className="h-52 overflow-hidden bg-white p-2"><img src={`/landing/${img}.webp`} alt={t} className="h-full w-full object-contain" loading="lazy" /></div>
              <figcaption className="border-t border-line p-4"><b>{t}</b><p className="mt-1 text-sm text-muted">{d}</p></figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted">Plus a cost estimate in PKR, DXF export for AutoCAD, saved versions and an AI review against the rules.</p>
      </section>

      {/* who */}
      <section id="who" className="border-y border-line bg-panel">
        <div className="mx-auto grid max-w-6xl gap-5 px-5 py-16 md:grid-cols-3">
          <div className="md:col-span-3"><p className="text-sm font-bold tracking-widest text-brick">WHO IT'S FOR</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight">Homes, institutions, in your language</h2></div>
          {[
            ['Homes', '3 marla to 2 kanal', 'Bedrooms, attached baths, drawing room, car porch, servant quarter, prayer room.'],
            ['Commercial', 'Hospitals · schools · gyms · offices', 'Room programmes from Pakistani standards, with wards, classrooms, labs, lifts and fire exits.'],
            ['Your language', 'English · اردو · Roman Urdu', 'Type "do manzil, 5 kamre" or "پانچ مرلے کا گھر": it replies the way you write.'],
          ].map(([t, s, d]) => (
            <div key={t} className="rounded-xl border border-line bg-paper p-5">
              <b className="text-lg">{t}</b>
              <p className="text-sm font-semibold text-brick" dir="auto">{s}</p>
              <p className="mt-2 text-sm text-muted" dir="auto">{d}</p>
            </div>
          ))}
          <p className="text-sm text-muted md:col-span-3">Built for builders and contractors, plot dealers and society sales offices, and families planning a home, including overseas Pakistanis.</p>
        </div>
      </section>

      {/* cta */}
      <section className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">Checked before you see it.</h2>
            <p className="mt-2 text-white/70">Concept plans and pre-checks in a minute. A licensed architect still signs the final drawings.</p>
          </div>
          <button className="btn-primary !px-6 !py-3 text-base" onClick={onStart}>Design my building</button>
        </div>
      </section>
      <footer className="mx-auto flex max-w-6xl justify-between px-5 py-6 text-xs text-muted">
        <span>© {new Date().getFullYear()} Pakland.ai</span>
        <span>Typical bylaw figures; confirm with your authority before approval.</span>
      </footer>
    </div>
  );
}
