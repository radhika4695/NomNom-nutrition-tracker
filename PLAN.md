# NomNom — Build Plan

A personal daily calorie counter (think MyFitnessPal) where every meal is logged
with a **photo**, and an AI vision model estimates the calories/macros from that
photo for you to confirm or correct.

- **Project root:** `/Users/radhikakulkarni/Desktop/Projects/calorie-counter`
- **Status:** Phase 7 complete — all planned phases done
- **Last updated:** 2026-08-07

---

## 1. Locked decisions

| Decision | Choice |
|---|---|
| Platform | Web app (PWA) — React + Vite + TypeScript + Tailwind |
| Scope | Personal MVP, single user |
| Photos | AI auto-estimation from photo (Gemini Flash), user confirms/edits |
| Storage | Local only — IndexedDB via Dexie.js; photos stored as blobs |
| Nutrition data | Hybrid: USDA FoodData Central **+** Open Food Facts |
| Usage | Laptop / localhost only — file upload + webcam capture |
| Cost | $0 |
| Package manager | **Bun 1.3** (see §3 — machine has no Node/npm) |

## 2. AI provider evaluation: why not OpenCode Go

OpenCode Go was evaluated and **rejected** as the app's vision backend, based on
the official docs (opencode.ai/docs/go):

- It is a subscription for **open coding models** (Kimi K3, DeepSeek V4, GLM-5.2,
  Qwen3.x, MiniMax, MiMo, Grok 4.5, GPT 5.6 Luna, Hy3…) — "tested and
  benchmarked for coding agent use."
- **No vision capability is documented** for any Go model endpoint; all usage
  tables are text tokens only (input/output/cached) with no image pricing.
- The usage budget (e.g. ~490 Kimi K3 requests/month) is sized for coding-agent
  sessions, not app runtime calls.

**Chosen: Google Gemini free tier (Flash model).**

### Gemini prerequisites (for Phase 4)

1. Google account → create a free API key at <https://aistudio.google.com>
   (no credit card).
2. Free tier ≈ 10–15 requests/min and hundreds of requests/day on Flash models.
   Expected app usage: ~5–15 requests/day. Ample headroom.
3. **Privacy note:** on the free tier Google may use submitted data to improve
   its models. Accepted for personal meal photos; revisit if that changes.
4. Key is stored in `.env` as `VITE_GEMINI_API_KEY` (git-ignored). Called
   directly from the browser — acceptable **only** because the app is
   localhost-only. A proxy becomes mandatory before any public deployment.

## 3. Resolved micro-decisions (defaults applied)

1. **Package manager: Bun** — *changed from the npm default* because this
   machine has no Node/npm installed (checked nvm, Homebrew, /usr/local);
   Bun 1.3.14 is installed and is a drop-in replacement (npm registry,
   `package.json`, `node_modules`). Commands: `bun install`, `bun add`,
   `bun dev`, `bun run build`.
2. **Macros (protein/carbs/fat) tracked in v1** — Gemini returns them anyway.
3. **Webcam capture included** (`getUserMedia` works on localhost), with file
   upload as the primary path.

## 4. Tech stack

- **Vite 8 + React 19 + TypeScript** (scaffolded)
- **Tailwind CSS 4** via `@tailwindcss/vite`
- **vite-plugin-pwa** — manifest + service worker (Phase 6)
- **Dexie 4** (+ `dexie-react-hooks`) — IndexedDB
- **react-router-dom 7** — routing (wired in Phase 2)
- **date-fns** — date handling
- External APIs: Gemini (vision), USDA FoodData Central, Open Food Facts

## 5. Data model (implemented in `src/types.ts`, `src/lib/db.ts`)

- **meals** — `id`, `timestamp` (logged time, used for day grouping),
  `updatedAt?` (stamped on every edit), `mealType`
  (breakfast/lunch/dinner/snack), `items[]`, `photoId?`, `notes?`
  - **MealItem** — `name`, `grams` (quantity), `unit?` (`g` | `ml`, default `g`;
    ml for beverages — nutritionally 1 ml ≈ 1 g for water-based drinks),
    `calories`, `protein`, `carbs`, `fat`,
    `source` (`ai` | `usda` | `off` | `manual`), `confidence?` (0–1, AI only)
- **photos** — `id`, `blob` (downscaled ~1024px JPEG), `thumbnail`
- **settings** — key-value rows: daily calorie goal, macro targets, units
- **cachedFoods** — normalized USDA/OFF results: `id` (`source:externalId`),
  `name`, `per100g` nutrients, `cachedAt`

Dexie indexes: `meals: id, timestamp, mealType` · `photos: id` ·
`settings: key` · `cachedFoods: id, source, name, cachedAt`

---

## 6. Phases

### Phase 0 — Prerequisites (manual, ~15 min)

- [ ] Gemini API key from <https://aistudio.google.com> → `.env` as `VITE_GEMINI_API_KEY`
- [ ] USDA FoodData Central key from <https://fdc.nal.usda.gov/api-guide.html>
      (free, ~1,000 req/hr) → `.env` as `VITE_USDA_API_KEY`
  - Open Food Facts needs **no** key.
- [x] JS toolchain verified → Bun 1.3.14

*(Keys are not needed until Phases 4–5; they don't block Phases 1–3.)*

### Phase 1 — Scaffold ✅ COMPLETE

- [x] `bunx create-vite@latest calorie-counter --template react-ts`
- [x] Deps: dexie, dexie-react-hooks, react-router-dom, date-fns;
      dev: tailwindcss, @tailwindcss/vite, vite-plugin-pwa
- [x] Tailwind wired via Vite plugin (`@import "tailwindcss"` in `index.css`)
- [x] PWA plugin configured (manifest; icons deferred to Phase 6)
- [x] `.env` + `.env.example`; `.gitignore` excludes `.env` and `dev-dist`
- [x] Dexie schema + TypeScript types (`src/types.ts`, `src/lib/db.ts`)
- [ ] `git init` + first commit *(awaiting user confirmation for the commit)*

### Phase 2 — Core tracker without AI ✅ COMPLETE

1. [x] Daily log screen: date navigation (prev/next day), meals grouped by
   breakfast/lunch/dinner/snack, running calorie total vs. daily goal.
2. [x] Manual meal entry form (name, grams, calories, optional macros) +
   edit/delete.
3. [x] Settings screen: daily calorie goal — manual entry or Mifflin–St Jeor
   calculator (age, sex, height, weight, activity).
4. [x] Routing wired (`react-router-dom`): `/` (log), `/settings`.
5. **Checkpoint:** manually log a full day; totals update correctly; data
   survives reload (IndexedDB). *(verify in browser)*

### Phase 3 — Photos ✅ COMPLETE

1. [x] Photo capture component: file picker + drag/drop + webcam
   (`getUserMedia`) — `src/components/PhotoCapture.tsx`.
2. [x] Client-side downscale/compress via canvas (~1024px longest side, JPEG) →
   store blob + thumbnail (~256px) in IndexedDB — `src/lib/images.ts`,
   `src/lib/photos.ts`.
3. [x] Attach photo to a meal (add/edit: attach, replace, remove); thumbnails
   shown in the daily log (`MealCard`). Deleting a meal deletes its photo.

### Phase 4 — AI estimation ✅ COMPLETE

1. [x] Gemini service (`src/lib/gemini.ts`): POST compressed photo to the Gemini
   Flash endpoint with a prompt demanding strict JSON:
   `[{ name, estimatedGrams, calories, protein, carbs, fat, confidence }]`.
   (Model overridable via `VITE_GEMINI_MODEL`; one retry on malformed JSON; HTTP
   auth/rate-limit errors are not retried and surface friendly messages.)
2. [x] Review screen: in the meal form, **Estimate with AI** prerills the
   editable item list (confirm-replace if rows already have content); user
   fixes names/grams/calories, deletes/adds rows → confirm saves the meal.
3. [x] AI values always labeled **estimates** in the UI — an amber note under the
   photo ("AI estimates — review and adjust before saving") and a "· AI est."
   marker on each AI-sourced item in the log cards.
4. **Checkpoint:** photo → estimate → edit → logged. *(verify in browser)*

### Phase 5 — Nutrition DB hybrid refinement ✅ COMPLETE

1. [x] Search service (`src/lib/foodSearch.ts`): query USDA + Open Food Facts in
   parallel; normalize both to per-100g nutrients; merge + dedupe by name; cache
   results in `cachedFoods` table.
2. [x] In the meal form, per-item **search icon** opens `FoodSearch` — pick a match
   → calories/macros recalculated from per-100g × grams/100 → source updates to
   `usda`/`off`. Changing grams on a database-verified row **auto-recalculates**
   (per-100g stored on the item).
3. [x] Text-search fallback: log without a photo via the same per-row search.

### Phase 6 — Progress & PWA polish ✅ COMPLETE

1. [x] Weekly view: daily totals bar chart vs. goal (`/trends`, recharts) + a
   per-day macro totals table (P/C/F in grams).
2. [x] PWA: manifest references the avocado `favicon.svg` as an installable icon
   (`purpose: any`). Service worker (vite-plugin-pwa, `autoUpdate`) precaches
   the built app for offline use. *(PNG 192/512 icons remain a future
   enhancement; SVG icon is accepted by modern browsers.)*
3. [x] **Export/import all data as JSON** — Settings → Backup & restore. Export
   downloads `nomnom-backup-YYYY-MM-DD.json` (photos base64-encoded). Import
   is **non-destructive**: it validates before clearing, aborts on empty/invalid
   files, and auto-downloads a `nomnom-pre-import-snapshot-*.json` of current
   data before any restore.

### Data-persistence hardening

- **Selected day survives reloads** (Log page saves/restores the viewed day in
  localStorage), so refreshing no longer drops you onto "today = empty" if you
  were viewing, e.g., Aug 7. Hijacked-future-date guard included.
- **Empty-today nudge**: when viewing today (empty) but meals exist on prior
  days, a banner points you to the most recent logged day with one click.
- **Log diagnostic** (`/debug-data`, unlisted in nav): renders meal/📸 counts by
  day so data presence can be self-verified.

### Phase 7 — Hardening ✅ COMPLETE

1. [x] Error handling matrix:
   - Missing Gemini key → friendly message tells you to add `VITE_GEMINI_API_KEY`.
   - Gemini rate limit (429) → "wait a minute and retry."
   - Bad AI JSON → one retry; if still bad, fall back to manual entry.
   - **Offline detection**: the Estimate button checks `navigator.onLine` and
     appends "You can still enter items manually below" on any failure.
2. [x] Light tests (Vitest, 20 tests, `bun run test`):
   - `sumItems` + `macroKcal` (Atwater 4/4/9), including empty input.
   - `dayRange` inclusive bounds.
   - `mifflinStJeor` (female/male) + activity-factor set sanity.
   - `dedupeByName` (case-insensitive, order-preserving).
   - `parseItems` (markdown fences, confidence clamping, unit coercion, skip-empty-name,
     non-list throw, empty array).
3. **Final checkpoint:** `bun run build` &amp; `bun run test` both pass.

---

## 7. Assumptions (all flagged; correct any that are wrong)

1. ~~npm over Bun~~ → **Bun**, because Node/npm is not installed on this machine.
2. Macros (P/C/F) tracked in v1 — near-zero extra cost.
3. AI accuracy ~±20–30% is acceptable; the review/edit screen is the
   mitigation. AI numbers are never presented as exact.
4. API keys in `.env`, called directly from the browser — fine for
   localhost-only; a proxy is required before any public deploy (out of scope).
5. Single browser, no sync — data lives in this browser's IndexedDB; JSON
   export is the backup story.
6. English UI; kcal + grams.
7. Webcam capture included; file upload is the primary path (laptop usage).
8. No account system, no backend server, no analytics; tests limited to the
   light Phase 7 set.

## 8. Deferred (not in v1)

- Barcode scanning
- Favorites / recents quick-add
- Deploy to free static hosting (phone camera use)
- Multi-user anything

## 9. Useful commands

```bash
bun install        # install deps
bun dev            # dev server (localhost)
bun run build      # type-check + production build
bun run preview    # preview the production build
```
