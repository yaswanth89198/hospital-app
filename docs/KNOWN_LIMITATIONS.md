# AnatoScan AI — Known Limitations & Release Blockers

This application is **not publish-ready for clinical use or live pharmacy commerce** until the gaps below are resolved.

## 1. Anatomy Atlas Coverage & Clinical Review

- **196-slot atlas manifest (`7 ages × 2 sexes × 2 views × 7 layers`):**
  - Available unique plates: **23 / 196**
  - Missing plates: **173 / 196**
  - Independently clinically approved plates: **0 / 196**
- Non-Young-Adult-Male regional lookups in `resolveAnatomyAsset()` strictly return `null` with an honest pending-curation message instead of substituting adult male plates.
- Overview plates cover **12 / 28** exact age × sex × view combinations (`16` pending).
- All **47 structured records** in `src/anatomy/completeAnatomyDataset.ts` carry `reviewStatus: 'educational_reference_pending_clinical_review'`.
- Dedicated region-specific hand muscle and hand nerve cutaway plates are not yet curated (`referenceImagePath: null` on those two records).

## 2. Asset Gaps Found on Disk

1. **`src/assets/images/edu_wbc_immune_1798136610402.jpg`** is **0 bytes** on disk. Replace with a valid licensed white blood cell microscopy educational asset before release.
2. **`public/assets/models/anatomy-male.glb` and `public/assets/models/catalog.json`** are not present on disk. Human Body Explorer stays in honest **2D mode**; do not claim interactive 3D GLB rendering until licensed BodyParts3D/Z-Anatomy assets are added.

## 3. Backend Persistence & Integrations Not Connected

- **Supabase Database:** Migration `supabase/migrations/0004_anatomy_and_pharmacy_full.sql` is ready, but live Supabase env vars (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are not configured here.
  - `/api/pharmacy/saved` and `/api/pharmacy/cart` currently operate in **in-memory demo mode** (returning `persistence: 'in_memory_demo_until_supabase_connected'`) alongside client `localStorage`.
- **Smart Pharmacy Commercial APIs:**
  - Zero live selling prices, discounts, stock status, partner pharmacies, payment processing, or order checkout.
  - 44 preserved items are non-commercial educational/regulatory references (22 DailyMed curated products + 14 medical devices + 8 generic ingredient references) plus official links (NPPA, PMBI Jan Aushadhi, CDSCO, NLEM).
- **Web Push Notifications:** `webPushConfigured: false` in `/api/health`.
- **Automated Visual Browser Testing:** Screenshot capture/visual QA could not be performed automatically in this runtime.

## 4. Clinical & Regulatory Requirements Before Public Release

- Independent review by qualified physicians/anatomists for all anatomy plates, Telugu/regional translations, triage rules, and medicine reference text.
- Licensed pharmacist and regulatory compliance review before enabling any prescription upload-to-order, live pharmacy partner API, or payment integration.
