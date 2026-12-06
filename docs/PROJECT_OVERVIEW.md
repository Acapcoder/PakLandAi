# Pakland.ai — AI House Design Studio: Project Overview

**One line:** a client describes a house in plain words (Urdu-English mix is fine) and gets back checked floor
plans, a front elevation, a rotatable 3D model and CAD files in about four minutes, instead of waiting one to three
weeks and paying an architect for a first concept.

---

## 1. The business case

| Question | Answer |
|---|---|
| **Who is the customer?** | Small construction firms, plot dealers and housing-society sales offices in Pakistan, plus families who own a 3 to 20 marla plot and want to see options before hiring an architect. |
| **What hurts today?** | A first concept takes 1 to 3 weeks and every change is another round trip. Builders re-draw the same 5, 10 and 20 marla plans by hand, and buyers cannot picture a plan from a sketch. |
| **Why would they pay?** | One concept saves days of drafting. A builder can show a buyer three checked layouts and a 3D model at the first meeting, then edit them live ("make bedroom 2 wider"). |
| **Why is it better than what they use now?** | Generic AI image tools draw pictures that cannot be built: doors into walls, windowless rooms, stairs that go nowhere. Here every design is checked by a geometry engine before it is shown, so the floor plans, the elevation and the 3D model all come from the same checked design. |

**How it could be sold:** a monthly plan for builders and dealers (unlimited concepts plus CAD export), and
pay-per-design for homeowners (one design with three revisions). CAD export (DXF/PDF) is the paid feature that
an architect or the authority submission actually needs.

**Honest scope:** this is software CAD checking, not a structural certificate or a municipal approval. A licensed
architect and engineer still sign the final drawings; the product shortens the time to the first good concept.

---

## 2. How it works, end to end

The core idea: **the AI never draws.** Gemini writes a short text script that cuts the plot into rectangles. A
geometry engine with no AI builds the house from that script, walks through it like a person, and sends back
whatever does not work. Gemini fixes its script until nothing is wrong. Every drawing is then made from that one
checked model.

```
 CLIENT ──"10 marla, 3 floors, 9 bedrooms, car porch, drawing room"──┐
                                                                     ▼
 ┌─ 1. AGENT CHAT ─────────────────────────────────────────────────────────────┐
 │  Brief reader (rules + Gemini) pulls out plot, storeys, rooms, must-haves.   │
 │  Guided interview asks only what the brief leaves open                       │
 │  ("where should the stair be?", "bedrooms per floor?").                      │
 │  Pakistan knowledge base (53 entries, vector search) adds regional context:  │
 │  marla size, typical setbacks per authority, storey heights. Context only:   │
 │  it never blocks a design, and the client's words always win.                │
 └───────────────────────────────────────────────┬─────────────────────────────┘
                                                 ▼
 ┌─ 2. ARCHITECTURE (concepts) ────────────────────────────────────────────────┐
 │  Gemini proposes 4 different layout ideas (stair position, where the lounge │
 │  sits, corridor or courtyard). Ideas already used for the same brief are    │
 │  skipped, so a second run gives a different house.                          │
 └───────────────────────────────────────────────┬─────────────────────────────┘
                                                 ▼
 ┌─ 3. DESIGN (ArchiScript, one floor at a time) ───────────────────────────── ◄──────┐
 │  PLOT 35 x 65                                                                │     │
 │  LEVEL 0 "GROUND FLOOR"                                                      │     │
 │  ROWS                                                                        │     │
 │    18 COLS                                                                   │     │
 │      16 | CAR PORCH    | car_porch | furniture: car                          │     │
 │      19 | DRAWING ROOM | drawing   | door: ENT LOBBY                         │     │
 │  The 4 concepts are designed in parallel; the best ground floor is kept, and │     │
 │  each upper floor is designed on top of it with its own room budget.         │     │
 └───────────────────────────────────────────────┬──────────────────────────────┘     │
                                                 ▼                                    │
 ┌─ 4. EVALUATION (geometry engine, no AI) ────────────────────────────────────┐      │
 │  Builds walls (9" outer, 4.5" inner), doors, windows and furniture, then     │      │
 │  checks:                                                                     │      │
 │   • every door sits on a real shared wall      • rooms don't overlap         │      │
 │   • every room can be walked to from the street / stair                      │      │
 │   • nobody walks through a bedroom, bath or across the stair                 │      │
 │   • bedrooms, lounge, kitchen get a window on open air                       │      │
 │   • the stair fits its steps and stacks floor to floor                       │      │
 │   • every listed bed, wardrobe, sofa, counter and WC fits clear of door swings │    │
 │   • no room or deep terrace hangs over empty space below                     │      │
 │   • the client's counts are met (bedrooms, attached baths per floor ...)     │      │
 └───────────────────────────────────────────────┬─────────────────────────────┘      │
                                                 ▼                                    │
                     problems?  ── 1–3 left ──► Gemini sends LINE EDITS only ─────────┤
                                ── many ──────► full repair, or a fresh start on ─────┘
                                                another concept after 3 failed rounds
                                                 │ none
                                                 ▼
 ┌─ 5. SELF-REVIEW ────────────────────────────────────────────────────────────┐
 │  Gemini reviews its own finished design as an architect in Pakistan:         │
 │  score /10, strengths, concerns (guest privacy, kitchen size, light) and     │
 │  suggestions. When the score is low it gets one round of line edits; the     │
 │  better version is kept only if the engine still passes it.                  │
 └───────────────────────────────────────────────┬─────────────────────────────┘
                                                 ▼
 ┌─ 6. 2D + ELEVATION + 3D (one massing model) ────────────────────────────────┐
 │  Floor plans: structural and furnished, every storey, roof, composite sheet  │
 │  Front elevation: same windows and doors at their plan positions, 4 facade   │
 │  styles (modern cantilever, Spanish/neoclassical, brick and timber, jaali     │
 │  and stone)                                                                  │
 │  3D: live rotatable viewer in the browser + two rendered views               │
 │  Exports: DXF, PDF, SVG, PNG, OBJ, Blender script                            │
 └───────────────────────────────────────────────┬─────────────────────────────┘
                                                 ▼
 ┌─ 7. REGENERATE (the conversation continues) ────────────────────────────────┐
 │  "delete the drawing room and add a study" / "make BED ROOM 2 3 ft wider"    │
 │  edits the SAME script, re-runs every check, shows the lines that changed,   │
 │  refuses a change that would break the house, and keeps every version so     │
 │  the client can go back.                                                     │
 └─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. The pieces

### Backend (Python, `api_server.py` on port 8000)

| File | Lines | Job |
|---|---|---|
| `generation/gemini_cad_engine.py` | 3,041 | Orchestrator: concepts, Gemini calls, floor-by-floor design, repair loop, line edits, self-review, drawing sheets, response |
| `generation/plan_geometry_engine.py` | 1,882 | The engine: walls, doors, windows, furniture placement and every physical check |
| `generation/design_script.py` | 723 | ArchiScript language, parser with line numbers, and the prompt that explains how the engine works |
| `generation/massing_render.py` | 1,042 | One 3D massing model → front elevation (4 styles), 3D views, 3D data for the browser viewer |
| `generation/brief_parser.py` | 1,311 | Reads the brief (rules + Gemini), the client checklist, and "add / remove" edits |
| `generation/brief_interview.py` | 302 | The guided interview: asks only what is missing |
| `generation/pakistan_rag.py` + `knowledge/` | 268 + 53 entries | Pakistan knowledge base with `gemini-embedding-001` vectors stored locally |
| `config/gemini_config.py` | — | Model list and settings; reads the key from `.env` |

**Main API routes**

| Route | Does |
|---|---|
| `POST /api/brief/read`, `/api/brief/interview` | Read the brief, run the interview |
| `POST /api/generate` (`prompt_only: true`) | Full design from the prompt |
| `POST /api/regenerate` | Change the design on screen (edits its script) |
| `POST /api/script/run`, `/api/script/converse` | Run a hand-edited script, or chat about it |
| `POST /api/export/{dxf,pdf,svg,png,obj,blend}` | CAD files |
| `POST /api/config/api-key` | Set the Gemini key from the app |
| `GET /output/...` | Drawings |

**Models:** `gemini-3-flash-preview` for design, with `gemini-2.5-flash` and `gemini-3.1-flash-lite` as fallbacks;
`gemini-embedding-001` for the knowledge base.

### Frontend (React 19 + Vite + Tailwind 4, port 5173)

- `pages/designs/NewDesignPage.tsx`: prompt or guided interview → progress → results with tabs for floor plans,
  elevation, 3D, checks and AI review, and cost estimate; versions and change history.
- `components/architectural/ArchitecturalPlanCanvas.tsx`: drawing viewer that fits the whole sheet, zooms where
  you point, opens full size.
- `components/architectural/Massing3DViewer.tsx`: drag to turn and tilt, scroll to zoom, auto-turn.
- `components/architectural/GuidedInterview.tsx`, `DesignScriptPanel.tsx`: interview and script editor.
- **Brand Assets (`client/public/`):** `pakland-logo.svg` and `pakland-logo.jpg` (Pakland.ai primary logo), plus `pakland-icon.svg` (app icon and browser favicon linked in `client/index.html`).

---

## 4. Why the design is trustworthy

| Typical AI design tool | This project |
|---|---|
| The model outputs coordinates or an image | The model outputs a script; exact geometry comes from code |
| Errors are invisible until a human checks | Every design passes physical checks before the client sees it |
| "Fix this" regenerates a new random house | Repairs are line edits; the rest of the house stays as it was |
| Plan, elevation and 3D drawn separately (they disagree) | All three come from one model |
| Hard-coded bylaw tables | Regional knowledge is context; the client's words decide |

---

## 5. Evaluation: what has been measured

- **Automated tests:** `python -m pytest tests/test_plan_geometry_engine.py -q` → **38 passed**. They cover the parser,
  every engine check, furniture, line edits, elevation and 3D model, the floor budget and the pipeline with a mocked
  model. They make no API calls.
- **Live runs** (real Gemini, through the frontend, Nov 2026):

  | Brief | Result | Time |
  |---|---|---|
  | 10 marla, 3 floors, 9 bedrooms with attached baths | PASS, 4/4 requirements, nothing unplaced | 289 s |
  | 5 marla, single storey, 5 bedrooms, no porch | PASS, 3/3 requirements | 228 s |
  | 5 marla, double storey, two families, 3 bedrooms per floor | PASS, 5/5 requirements | 224–436 s |
  | Regenerate: "make bedroom 1 two feet deeper" | Applied in 23 s, still PASS, changed lines listed | 23 s |

- **Known gaps:** not every run passes (earlier runs failed on daylight or door placement before the line-edit
  repair). Passing the engine is not the same as a great house: the AI's own review scored those same designs 3 to
  6 out of 10. Designs take 4 to 7 minutes. Version history lives in the browser and is lost on reload.

---

## 6. Run it

1. `pip install -r requirements.txt` and `cd frontend && npm install`
2. Copy `.env.example` to `.env` and put your Gemini key in it; copy `frontend/.env.example` to `frontend/.env`.
3. `powershell -File start_all.ps1`, or start `python api_server.py --port 8000` and
   `npm run dev -- --host 127.0.0.1 --port 5173` (in `frontend/`).
4. Open http://127.0.0.1:5173

---

## 7. Note for Air Webathon '26 (6 December 2026)

The challenge rules say **everything must be built from scratch between 9:00 AM and 1:00 PM**. This repository was
built over weeks, so it cannot be demoed as the day's entry. What carries over is the **idea and the
architecture**, which a team can rebuild in four hours in a smaller form:

- **Customer and pitch:** sections 1 and 4 above answer the four founder questions.
- **A four-hour scope that still shows the core idea:**
  1. Prompt box → Gemini returns a small script of rooms in bands and columns (single storey only).
  2. A short validator (about 150 lines): rooms fill the plot, every room touches a corridor or lounge, every
     bedroom touches the front or back edge.
  3. Failures go back to Gemini once or twice.
  4. Draw the plan as SVG in the browser; extrude the rectangles to a simple 3D view with three.js.
  5. Deploy the backend and frontend; logins and saved designs if time allows.
- **What makes it worth buying on the day:** "checked before you see it" plus live edits in plain words.
