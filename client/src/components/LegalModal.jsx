export default function LegalModal({ doc = 'privacy', onClose, onSwitch }) {
  const isPrivacy = doc === 'privacy';
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-paper text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-panel px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitch?.('privacy')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${isPrivacy ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSwitch?.('terms')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${!isPrivacy ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
            >
              Terms &amp; Conditions
            </button>
          </div>
          <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={onClose}>✕</button>
        </div>

        <div className="space-y-4 p-5 text-sm leading-relaxed text-ink/85 sm:p-6">
          {isPrivacy ? (
            <>
              <div>
                <h2 className="text-xl font-extrabold text-ink">Privacy Policy</h2>
                <p className="mt-1 text-xs text-muted">Last updated: December 2026 · Pakland.ai</p>
              </div>
              <section>
                <h3 className="font-bold text-ink">1. Data We Collect</h3>
                <p className="mt-1 text-muted">
                  We store your account profile (name, email, optional company), salted &amp; hashed passwords (scrypt), saved building briefs, generated floor-plan scripts, monthly usage counters, and billing profile preferences.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-ink">2. How We Use Your Data</h3>
                <p className="mt-1 text-muted">
                  Your briefs and layout scripts are sent to Google Gemini APIs solely to generate and repair architectural concepts, reviews, and optional photoreal renders. We do not sell your personal data or building plans to third parties.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-ink">3. Storage &amp; Security</h3>
                <p className="mt-1 text-muted">
                  Accounts, sessions, and projects are persisted in encrypted Upstash Redis storage over HTTPS. You can delete any saved project directly from your Studio sidebar at any time.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-ink">4. Contact</h3>
                <p className="mt-1 text-muted">
                  For data deletion or privacy requests, contact the Pakland.ai team at support@paklandai.buzzetric.com.
                </p>
              </section>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-xl font-extrabold text-ink">Terms &amp; Conditions</h2>
                <p className="mt-1 text-xs text-muted">Last updated: December 2026 · Pakland.ai</p>
              </div>
              <section>
                <h3 className="font-bold text-ink">1. Architectural Concept Scope</h3>
                <p className="mt-1 text-muted">
                  Pakland.ai generates early-stage architectural concepts, geometry pre-checks, 3D massing models, and approximate PKR cost estimates. These are concept drawings only and do not constitute structural engineering certification or municipal authority approval. A licensed architect and structural engineer must review and sign final construction drawings.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-ink">2. Plans, Usage Limits &amp; Cancellation</h3>
                <p className="mt-1 text-muted">
                  All features are unlocked on the Free tier subject to monthly usage quotas. Paid plans (Builder Pro and Society Studio) expand monthly limits and can be switched or cancelled anytime from Billing Settings. Cancelling immediately returns your account to Homeowner Free.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-ink">3. Ownership of Exports</h3>
                <p className="mt-1 text-muted">
                  You retain full rights to use, edit, share, and hand off your exported SVG, PDF, DXF, OBJ, and rendered images to your clients, contractors, or architects.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-ink">4. Demo Billing Notice</h3>
                <p className="mt-1 text-muted">
                  Current plan upgrades run in direct demo mode with no external payment processor and no real charges.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
