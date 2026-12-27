# AnatoScan AI — Production Validation & Testing Report

**Date:** 2026-12-27  
**Environment:** Linux container (Node.js v22.24.0, Vite 8.3.0, Express 4.21.2)

## 1. Automated Test Suites (`npx tsx tests/*.test.ts`)

| Suite | Result | Details |
| --- | --- | --- |
| `tests/atlas196Audit.test.ts` | PASS (6/6) | `required=196`, `available_unique=23`, `missing=173`, `clinically_approved=0`. Zero circle/dot overlays, zero adult-male substitution, valid Left/Right contours. |
| `tests/completeAnatomy.test.ts` | PASS | 47 structured records, 0 broken images, Telugu labels, scientific invariants (skull 8+14, brain zero bones, hand 27, foot 26, pediatric ossification centers, skin 5 vs 4), exact Scan copy, 44 preserved Pharmacy reference records, `Oral liquids`, NLEM link, saved/cart helpers. |
| `tests/interactiveAnatomy.test.ts` | PASS | 6-language strings, 7 age groups, 8 required muscles, eye ≠ brain, nerves vs vessels separated, `12/28` exact overview plates (`16` pending). |
| `tests/patientJourney.test.ts` | PASS (8/8) | Hospital Bill Decoder exact paise math, report timeline, prescription comparison, masking, leave draft disclaimer, local CRUD/wipe. |
| `tests/rules.test.ts` | PASS (2 asset skips) | Dataset integrity, triage safety, emergency override, 14 organs, URL/phone sanitizers, 23 languages + RTL, `BottomNav` Pharmacy slot 4, `Call`/`Directions`. Skipped with warnings: missing optional `public/assets/models/` GLB and 0-byte `src/assets/images/edu_wbc_immune_1798136610402.jpg`. |
| `tests/scanWorkflow.test.ts` | PASS (7/7) | Safe scan workflow invariants. |
| `tests/smartPharmacy.test.ts` | PASS (8/8) | 17 categories, 12 body-system groups, CSV/JSON validation, strict price comparison unavailability, hospital-use/controlled lock, BottomNav slot 4. |

## 2. Build, Code Splitting & Lint Verification

- `npm run lint` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run build` (`vite build`): **PASS**
  - Code-split chunks verified in `dist/assets/`:
    - `react-vendor`: 529 KB
    - `icons-vendor`: 81 KB
    - `maps-vendor`: 130 KB
    - `three-vendor`: 1.5 MB
    - `index`: 1.8 MB (CSS: 121 KB)

## 3. Live Server, Security & SEO Endpoint Checks (`http://localhost:3000`)

| Check | Result |
| --- | --- |
| `GET /api/health` | `200 OK` — `visionConfigured: true`, `mapsConfigured: true`, `supabaseConfigured: false`, `webPushConfigured: false` |
| Security headers on `/api/health` | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), geolocation=(self), microphone=(self)`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store` |
| `GET /robots.txt` | `200 OK` — allows `/`, `/privacy.html`, `/terms.html`; blocks `/api/` and private routes; points to live `<APP_URL>/sitemap.xml` |
| `GET /sitemap.xml` | `200 OK` — valid XML sitemap with dynamic `<APP_URL>` |
| `GET /privacy.html` & `/terms.html` | Both `200 OK` |
| Anatomy & Pharmacy APIs | Verified previously: `structures?regionId=head&layer=bones` (`14`), `manifest` (`14/196`), `audit` (`196 / 23 / 173 / 0`), `saved` & `cart` POST/DELETE (qty clamped `1..20`, `in_memory_demo_until_supabase_connected`) |
| Secret scan (`src/`, `index.html`, `public/`) | No hardcoded API keys or `SUPABASE_SERVICE_ROLE_KEY` bundled in client code |

## 4. Not Verified in This Environment

- Interactive browser screenshot/visual QA across mobile, tablet, and desktop viewports (unavailable in this runtime).
- Real Google Cloud Run public deployment URL & live Google Search Console indexing (requires publishing via AI Studio Publish button + owner verification).
- Live Supabase database connection and `0004_anatomy_and_pharmacy_full.sql` execution.
- Converting the 106 JPG/PNG files in `src/assets/images/` (63 MB) to WebP/AVIF (requires image optimization pass + manifest update to avoid broken links).
