# NomNom — Point. Capture. Nom.

**NomNom** is a personal calorie counter. Log every meal with a photo, let an AI
vision model estimate the calories and macros, then confirm or correct the numbers
yourself. All data lives in your browser — there is no backend, no account, and
no analytics.

> Treat every number NomNom shows you as a friendly guess — not a verdict.

## Features

- 📸 **Photo-first logging** — capture via file picker, drag-and-drop, or webcam.
  Photos are downscaled client-side (~1024px JPEG + 256px thumbnail) before storage.
- 🤖 **AI estimation** — Google Gemini analyzes the photo and pre-fills each item's
  name, portion (g/ml), calories, macros, and a per-item confidence score.
- ✅ **You stay in control** — every estimate is fully editable before saving, and AI
  values are always labeled `AI est.` in the log.
- 🍽️ **Food-database verification** — per-item search against USDA FoodData Central
  and Open Food Facts (merged, deduplicated, cached). Per-100g values auto-recalculate
  when you change the quantity.
- 🧮 **Transparent math** — per-item Atwater breakdown (P×4 + C×4 + F×9) and
  macro-derived vs. stated totals shown side by side, so you can see where every
  calorie figure came from.
- 📈 **Weekly trends** — daily calorie bar chart vs. your goal, macro totals table,
  and rolling averages.
- 🎨 **Theming** — light/dark/system mode, accent colors, and macOS-style
  frosted-glass "vibrancy" wallpapers.
- 💾 **Local-first storage** — all meals, photos, and settings in IndexedDB;
  one-click JSON export/import backup (import validates first and auto-snapshots
  your current data before restoring).
- 📱 **Progressive Web App (PWA)** — a PWA is a website that behaves like an
  installed app: you can add NomNom to your home screen / desktop from your
  browser, launch it in its own window, and use it **offline** (a service worker
  pre-caches the app so it loads even without a network).
- 🧮 **Goal calculator** — optional Mifflin–St Jeor BMR × activity estimate as a
  starting point for your daily goal.

## How it works

1. **Capture** — take or drop a photo of your meal.
2. **Estimate** — the photo (as a compressed JPEG) is sent to Google Gemini with a
   prompt that demands strict JSON via a response schema:
   `[{ name, estimatedGrams, unit, calories, protein, carbs, fat, confidence }]`.
3. **Review & correct** — the AI's items pre-fill an editable form. Fix names,
   portions, or macros; delete or add rows. Nothing is saved until you confirm.
4. **Verify (optional)** — tap the search icon on any row to check it against USDA
   FoodData Central or Open Food Facts and adopt exact per-100g values.
5. **Store** — the meal is saved locally in IndexedDB and grouped by day/meal type.
6. **Reflect** — daily breakdowns and weekly trends show totals, macro composition,
   and the source of every number (AI / USDA / Open Food Facts / manual).

The app was built in seven phases (scaffold → core tracker → photos → AI estimation →
database hybrid → trends/PWA → hardening), one committed phase at a time. The full
build log and every locked decision live in [PLAN.md](PLAN.md).

## AI models & tooling

NomNom was **planned and built with [OpenCode](https://opencode.ai) using the GLM 5.2
model** — including the phased build plan, the Gemini integration, the error-handling
matrix, and the test suite.

**Runtime vision is provided by Google Gemini 2.5 Flash (free tier)** — the only AI
that runs as part of the app itself. Overridable via `VITE_GEMINI_MODEL`.

Why this split:

- **OpenCode** (a coding-agent subscription for open models such as GLM 5.2) was the
  right tool for *building* the app, but was evaluated and **rejected as the app's
  vision backend**: its model endpoints document no vision capability, and its usage
  budgets are sized for coding-agent sessions, not per-meal app calls.
- **Gemini Flash** was chosen for runtime estimation: it accepts images natively,
  supports a strict JSON response schema (which makes parsing deterministic), and its
  free tier (~10–15 requests/min, hundreds/day) offers ample headroom over NomNom's
  expected usage of ~5–15 requests/day.

## Claims & nuances

What NomNom does and doesn't claim:

- **Estimates are rough.** Photo-based calorie estimation can be off by **20–30% or
  more**, mostly because portion size is genuinely hard to judge from a photo. AI
  numbers are never presented as exact and are always labeled as estimates. The
  editable review screen is the intended mitigation — you are the final word.
- **Two totals can disagree.** The sum of stated per-item calories can differ from
  the Atwater macro-derived total (P×4 + C×4 + F×9) because individual entries
  aren't always internally consistent. NomNom shows both rather than hiding the
  discrepancy.
- **Beverage shorthand.** `ml` is treated as nutritionally ≈ `g` (valid for
  water-based drinks).
- **Single-user, single-browser.** Data lives in one browser's IndexedDB — there is
  no sync, no accounts, no multi-device support. JSON export is the backup story;
  clearing browser data erases everything.
- **Units & language.** kcal and grams only; English UI.

## Disclaimers

NomNom is **not a doctor, dietitian, nutritionist, or healthcare provider**, and its
estimates — including those from the AI and the food databases — are approximate.
They exist for curiosity, learning, and mindfulness about meals, **not for diagnosis
or treatment**.

- Calorie tracking is a **personal and subjective choice** — there is no "right" way
  to do it, and it isn't for everyone. Talk to a healthcare provider before making
  sudden changes to how you eat or move.
- General adult baselines (from NIH/NHLBI healthy-weight materials): most women
  shouldn't drop below ~**1,200 kcal/day** and most men below ~**1,500 kcal/day**
  without medical supervision; very-low-calorie diets (≤800 kcal/day) require
  clinical supervision.
- If counting starts to feel stressful, obsessive, or worrying, step back — and
  consider speaking with a qualified professional. Food is also about enjoyment,
  culture, and community.
- **Free-tier caveat:** on Google's free tier, submitted data may be used to improve
  its models. Meal photos are only sent when you press "Estimate with AI".

## Privacy & data

- All meals, photos, and settings are stored **locally in your browser**
  (IndexedDB). Nothing is uploaded to any server of mine.
- A photo leaves your machine **only** when you request an AI estimate (sent to
  Google's Gemini API).
- The API key lives in a git-ignored `.env` and is called **directly from the
  browser** — acceptable **only because NomNom is a localhost/personal app**. A
  server-side proxy is **mandatory** before any public deployment.
- **Back up regularly** (Settings → Backup & restore). Clearing browser data erases
  everything.

## Getting started

Prerequisites:

- [Bun](https://bun.sh) 1.3+
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com)
- *(Optional)* a free USDA FoodData Central key from
  [fdc.nal.usda.gov](https://fdc.nal.usda.gov/api-guide.html) — Open Food Facts
  needs no key

```bash
cp .env.example .env   # add your keys
bun install
bun dev                # http://localhost:5173
```

| Command           | Purpose                                  |
| ----------------- | ---------------------------------------- |
| `bun dev`         | Dev server (HMR)                         |
| `bun run build`   | Type-check + production build             |
| `bun run preview` | Preview the production build             |
| `bun run test`    | Run the unit tests (Vitest)              |
| `bun run lint`    | Lint (oxlint)                            |

## Tech stack

| Layer        | Choice                                        |
| ------------ | --------------------------------------------- |
| Framework    | React 19 + TypeScript 6 + Vite 8             |
| Styling      | Tailwind CSS 4 (`@tailwindcss/vite`)         |
| Storage      | Dexie 4 (IndexedDB) + `dexie-react-hooks`    |
| Routing      | react-router-dom 7                           |
| Charts       | recharts 3                                   |
| Dates        | date-fns 4                                   |
| PWA support  | vite-plugin-pwa (web app manifest + offline service worker) |
| AI vision    | Google Gemini 2.5 Flash (structured JSON)   |
| Food data    | USDA FoodData Central + Open Food Facts      |
| Testing     | Vitest 4 · Linting: oxlint                  |

## Testing & quality

20 unit tests cover the nutrition math (Atwater factors), day-boundary logic, the
Mifflin–St Jeor calculator, search deduplication, and the AI-response parser
(markdown fences, confidence clamping, unit coercion, malformed payloads).
`bun run build` runs a full type-check before every production build.

## Roadmap

Ideas deliberately deferred beyond v1 (see PLAN.md §8):

- Barcode scanning
- Favorites / recents quick-add
- Free static hosting for phone-camera use (requires an API-key proxy first)
- Multi-device sync
- PNG PWA icons (192/512) alongside the SVG icon

## Screenshots

<!-- TODO: add screenshots of the daily log, meal form with AI estimates,
     weekly trends, and theming/vibrancy settings -->

## Author

[@radhika4695](https://github.com/radhika4695) — personal project.

## License

[MIT](LICENSE)
