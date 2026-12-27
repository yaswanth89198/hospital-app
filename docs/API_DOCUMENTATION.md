# AnatoScan AI — API Documentation

All `/api/*` endpoints carry `X-Robots-Tag: noindex, nofollow`, security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`), and sliding-window rate limiting (`180 req/min` standard, `25 req/min` for AI/upload POST routes; `/api/health` is exempt).

## System & SEO Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Runtime health check (`ok`, `environment`, `visionConfigured`, `mapsConfigured`, `supabaseConfigured`, `webPushConfigured`, `uptimeSeconds`). |
| `GET` | `/api/push/status` | Honest server-side Web Push capability status (VAPID key presence). |
| `GET` | `/robots.txt` | Dynamic crawler rules referencing `<APP_URL>/sitemap.xml` and blocking `/api/` and private paths. |
| `GET` | `/sitemap.xml` | Dynamic XML sitemap listing `/`, `/privacy.html`, and `/terms.html` using `APP_URL` or live host. |

## Anatomy Endpoints

| Method | Path | Query Params | Description |
| --- | --- | --- | --- |
| `GET` | `/api/anatomy/structures` | `regionId`, `layer`/`system`, `q` | Queries the 47 structured anatomy records (English, Telugu, scientific name, verified counts, image paths, pending clinical review status). |
| `GET` | `/api/anatomy/manifest` | `ageGroup`, `sex`, `view`, `layer` | Queries the strict 196-slot manifest (`7 ages × 2 sexes × 2 views × 7 layers`) without adult-male substitution. |
| `GET` | `/api/anatomy/audit` | — | Returns exact inventory counts (`required: 196`, `available: 23`, `missing: 173`, `clinicallyReviewed: 0`). |

## Smart Pharmacy Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/pharmacy/catalog` | Returns explicit non-commercial status (`liveCommercialRecordCount`, `activePartnerCount`, `sellingPriceStatus`, `unavailableApis`, `officialSources`). |
| `GET` / `POST` / `DELETE` | `/api/pharmacy/saved` (`/:productId`) | Manages saved reference products. Currently returns `persistence: "in_memory_demo_until_supabase_connected"`. |
| `GET` / `POST` / `DELETE` | `/api/pharmacy/cart` (`/:productId`) | Manages non-checkout availability inquiry cart (quantity clamped `1..20`, hospital-use flagged). Currently returns `persistence: "in_memory_demo_until_supabase_connected"`. |

## Optional Consented Vision, OCR & Maps Proxy Endpoints

- `POST /api/observe` — Consented surface-only external visual description (uses server-side `GEMINI_API_KEY`; never diagnoses internal conditions).
- Prescription & Report scanner multipart upload routes — Validate actual file MIME magic bytes (PDF/JPG/PNG/WebP), page limits, and size caps.
- Hospital lookup proxy routes — Uses server-side `GOOGLE_MAPS_API_KEY` (falls back to `VITE_GOOGLE_MAPS_API_KEY` if configured) with veterinary exclusion.
