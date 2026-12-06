<p>
  <img src="client/public/pakland-logo.svg" alt="Pakland.ai Logo" width="240" />
</p>

# Pakland.ai

Checked house plans in about a minute. A builder types a brief in plain words ("7 marla, double storey, 4 bedrooms, car porch"). Gemini drafts three layouts as a short JSON script, a geometry engine with no AI checks every door, room, window and stair, failures go back for repair, and the result comes out as floor plans, a 3D model, a cost estimate and a DXF file.

## The four founder questions

- **Customer:** small builders, plot dealers and housing-society sales offices in Pakistan, plus families with a 5 to 20 marla plot.
- **Problem:** a first concept takes 1 to 3 weeks and architect fees, every change is another round trip, and buyers can't read a sketch.
- **Why pay:** checked plans, 3D and a cost estimate at the first buyer meeting, edited live in plain words.
- **Why better:** AI image tools draw houses that can't be built. Here the AI only writes a script; code checks it before anyone sees it.

## How it works

```
brief ─► rules parser ─► Gemini: 3 concepts in parallel (JSON layout script)
                              │
                              ▼
                 geometry engine (shared/engine.js, no AI)
                 doors · access · daylight · sizes · stairs · overhangs · client counts
                              │ problems?
             ┌── engine re-points broken doors (code) ──┐
             └── Gemini repairs with the built geometry ┘ up to 3 rounds, best kept
                              │
                              ▼
       plan SVG · 3D (three.js) · cost · DXF  ◄── edits as line operations, re-checked,
                                                  refused if they break the house
```

A code template (`shared/templates.js`) is also generated and checked, so the demo still works if the AI is down. It is labelled "template".

## Run locally

```bash
npm run install:all
# .env in the repo root needs GEMINI_API_KEY (optional: GEMINI_DESIGN_MODEL, default gemini-2.5-flash)
npm run dev:server      # API on :8000
npm run dev:client      # UI on :5173 (proxies /api)
```

Or build once and serve everything from the API: `npm run build && npm start`, then open http://localhost:8000.

Tests: `npm --prefix server test` (engine, parser, templates, line edits; no API calls).

## Deploy (Render)

1. Push the repo to GitHub (`.env` is git-ignored).
2. On Render: New → Blueprint → pick the repo (uses `render.yaml`).
3. Set `GEMINI_API_KEY` in the service's environment.

Saved users and projects live in `server/data/db.json`. That's fine for a demo, but Render's free disk resets on redeploy.

## Layout

- `shared/`: engine, brief parser, templates, line edits (used by server and client)
- `server/src/`: Express API, Gemini client, orchestrator, JSON store with scrypt passwords
- `client/src/`: React + Tailwind UI, SVG plan, three.js viewer, DXF export
- `client/public/`: brand assets (`pakland-logo.svg`, `pakland-logo.jpg`, and `pakland-icon.svg` used as the app favicon)

## Branding & Assets

- **Primary Logo (SVG):** `client/public/pakland-logo.svg` (rendered in the app header & auth screen via the `Logo` component in `client/src/App.jsx`)
- **Primary Logo (JPG):** `client/public/pakland-logo.jpg` (high-resolution horizontal lockup for decks and marketing)
- **Favicon / Icon Mark (SVG):** `client/public/pakland-icon.svg` (linked in `client/index.html` and `docs/workflow_diagram.html`)

Concepts only: a licensed architect and engineer sign final drawings.

## Deploy on Vercel (front end + API in one project)

1. Import the GitHub repo in Vercel. Settings come from `vercel.json`: the React app builds to `client/dist`, and the Express API runs as one serverless function (`api/index.js`) under `/api`.
2. Add environment variables: `GEMINI_API_KEY` (required), optionally `GEMINI_DESIGN_MODEL`, `GEMINI_PRIMARY_MODEL`.
3. Storage: add **Upstash Redis** from the Vercel Marketplace (Storage tab). It sets `KV_REST_API_URL` / `KV_REST_API_TOKEN`, and accounts and projects are kept there. Without it the API still works but data lives in `/tmp` and resets on cold starts. `/api/health` shows the storage mode.
