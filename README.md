# AnatoScan AI

A mobile-first human anatomy education atlas, conservative symptom/scan workflow, patient-journey companion, and non-commercial Smart Pharmacy reference platform (React + Vite + Express + TypeScript).

> **Educational use only. Not medical diagnosis or live medicine commerce.** Ordinary photographs cannot detect internal injuries, fractures, nerve damage, infections, or cancer. This build is **not clinically approved** and **not publish-ready for clinical/pharmacy transactions** until independent clinical review and authorized pharmacy integrations are completed.

## Key Modules Preserved & Upgraded

- **Human Body Explorer (7 layers × Front & Back)**: `Overview`, `Bones`, `Muscles`, `Nerves`, `Skin`, `Organs`, and `Blood Vessels` with transparent clickable SVG polygon regions (no circles or numbered dots) and strict anatomical Left/Right orientation (Front: subject right `x < 50`; Back: subject right `x > 50`).
  - Expanded Front & Back contours (`face`, `jaw`, `brain`, `heart_region`, `lung_right`, `lung_left`, `upper_back`, `middle_back`, `triceps_right`, `triceps_left`, `sole_right`, `sole_left`).
  - **47 structured anatomy records** (`src/anatomy/completeAnatomyDataset.ts`) with English, **Telugu**, scientific name, paired/unpaired status, verified counts where established (22 skull bones = 8 cranial + 14 facial; 27 hand bones; 26 foot bones; thick glabrous skin = 5 epidermal layers vs thin skin = 4), pediatric ossification-center fusion guidance (~270–300 centers fusing toward ~206 adult bones), age/sex notes, exact verified image links (0 broken), and `educational_reference_pending_clinical_review` status.
  - **Strict 196-slot atlas manifest** (`7 ages × 2 sexes × 2 views × 7 layers`): **23 unique plates available**, **173 missing**, **0 independently clinically approved**. No adult-male substitution is applied for children, females, or seniors.
- **Smart Pharmacy (8-tab Bottom Nav Slot 4; Care Guide preserved as nested route)**:
  - **17 standardized categories** (including `Oral liquids`) and **44 preserved reference records** (22 NIH DailyMed curated medicine records + 14 medical devices + 8 generic ingredient references), with zero fabricated Indian prices, stock, discounts, or packaging.
  - Official reference links to **NPPA**, **PMBI Jan Aushadhi**, **CDSCO**, and **NLEM**.
  - **Saved Products** and **Availability Inquiry Cart** (pack quantity selector clamped `1..20`, hospital-use lock, no payment/checkout simulation).
- **Scan Results & Medicine Info Link**:
  - Exact normal copy: `"No obvious external abnormality is visible in this photo. This does not rule out an underlying medical problem."`
  - **View in Pharmacy** button on extracted prescription items routes directly to the `Pharmacy` tab pre-filtered to that medicine.
- **Preserved App Features**: Home, Prescription Scanner, Medical Report Scanner, Body Index, My OP, Calendar, Search, Emergency SOS (`112`), Smart Alerts, Nearby Hospitals & Google Maps (veterinary excluded, consent GPS, manual search, directions), multilingual support (English + Indian languages incl. Telugu), and Patient Journey tools.

## Database & Backend APIs

- Migration ready at `supabase/migrations/0004_anatomy_and_pharmacy_full.sql` (6 RLS-protected tables: `anatomy_structures`, `anatomy_assets`, `anatomy_age_sex_references`, `pharmacy_saved_products`, `pharmacy_inquiry_carts`, `user_preferences`).
- Server endpoints in `server.ts`:
  - `GET /api/health`
  - `GET /api/anatomy/structures` (filters: `regionId`, `layer`/`system`, `q`)
  - `GET /api/anatomy/manifest` (filters: `ageGroup`, `sex`, `view`, `layer`)
  - `GET /api/anatomy/audit` (exact 196-slot coverage)
  - `GET/POST/DELETE /api/pharmacy/saved` (in-memory demo persistence until Supabase is connected)
  - `GET/POST/DELETE /api/pharmacy/cart` (in-memory demo persistence until Supabase is connected; quantity clamped `1..20`)
  - `GET /api/pharmacy/catalog` (explicitly reports zero live commercial records/partners until authorized APIs are connected)

## Local Commands

```bash
npm install
npm run dev      # Express + Vite middleware on port 3000
npm run lint     # tsc --noEmit
npm run build    # Production Vite build
for f in tests/*.test.ts; do npx tsx "$f"; done
```

See `docs/TESTING_REPORT.md`, `docs/KNOWN_LIMITATIONS.md`, and `docs/DEPLOYMENT_GUIDE.md` for full verification details and release blockers.
