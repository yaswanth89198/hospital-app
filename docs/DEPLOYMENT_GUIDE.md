# AnatoScan AI — Google Cloud Run Deployment & SEO Guide

## 1. Publish via Google AI Studio (Recommended Path)

Click the inline **Publish** button in chat to open Google AI Studio's Cloud Run deployment flow. Once published, AI Studio assigns a permanent public HTTPS URL without requiring viewers to access your workspace.

> **Important Readiness Note:** Only publish publicly as an **educational anatomy and health-information beta**. Do **not** market it as clinically certified, diagnostic, or live online pharmacy commerce until independent clinical review, missing atlas assets, and authorized pharmacy integrations are complete.

## 2. Manual Google Cloud Run Deployment (Using Included `Dockerfile`)

```bash
# Set project & region
export PROJECT_ID="your-gcp-project-id"
export REGION="asia-southeast1"

# Build & deploy from source using Dockerfile
gcloud run deploy anatoscan-ai \
  --source . \
  --region "$REGION" \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 0 \
  --max-instances 5 \
  --memory 1Gi \
  --cpu 1 \
  --set-env-vars "NODE_ENV=production"
```

Store secrets (`GEMINI_API_KEY`, `GOOGLE_MAPS_API_KEY`, optional `SUPABASE_SERVICE_ROLE_KEY`) in **Google Secret Manager** and mount them via `--set-secrets` rather than committing `.env` files.

### Budget Monitoring (Required Before Scaling)
In Google Cloud Console → **Billing → Budgets & alerts**, create a monthly budget (for example, $5–$25/month for low-traffic educational beta) with alerts at 50%, 80%, and 100%.

### Estimated Monthly Hosting Cost (Low-to-Moderate Traffic)
- **Cloud Run (scale to zero, `min-instances=0`, 1 GiB RAM):** ~$0–$5/month (within free tier for low traffic).
- **Gemini API & Google Maps Platform:** Usage-based; stays within free tiers at small test volume and scales with real calls/uploads.
- **Optional Supabase Free Tier:** $0/month (up to free-tier limits).
- **Custom Domain Registration (optional):** ~$10–$60/year depending on TLD (`.com`, `.in`, `.ai`).
- **Total estimate (educational beta):** **~$0–$15/month** (plus domain if purchased later).

## 3. Custom Domain Options & HTTPS

Public web checks showed no active corporate platforms matching `anatoscanai.com`, `anatoscan.ai`, or `anatoscanai.in`, **but live registrar availability must be verified directly** (e.g., Google/Squarespace Domains, Cloudflare Registrar, GoDaddy, Namecheap) before purchase. Do not purchase until you confirm availability and pricing.

Once you own a domain:
1. Open Cloud Run → **Manage Custom Domains** (or Domain Mappings / Cloud Load Balancer).
2. Add your domain and configure the DNS `A`/`AAAA`/`CNAME` records provided by Google Cloud.
3. Wait for managed HTTPS TLS certificate provisioning.
4. Update `APP_URL` environment variable to your permanent `https://...` domain so `/robots.txt`, `/sitemap.xml`, and canonical `<link>` tags automatically reflect it.

## 4. Google Search Console Verification & Indexing

Search indexing has **not** been performed yet. After publishing to your permanent public HTTPS URL:
1. Open [Google Search Console](https://search.google.com/search-console) and add a **URL prefix** property matching your exact published `https://...` URL (or a **Domain** property if using a custom domain).
2. Verify ownership using **HTML tag** (add the `<meta name="google-site-verification" ...>` tag Google gives you into `index.html`) or DNS `TXT` record.
3. In **Sitemaps**, submit `<YOUR_PUBLIC_URL>/sitemap.xml`.
4. In **URL Inspection**, enter `<YOUR_PUBLIC_URL>/` and click **Request Indexing**.
5. Confirm Google indexes only `/`, `/privacy.html`, and `/terms.html` — `/api/*` is blocked via both `robots.txt` and `X-Robots-Tag: noindex, nofollow`.

## 5. GitHub Upload Preparation

- `.gitignore` excludes `node_modules/`, `dist/`, `.env*` (keeping `.env.example`), `*.zip`, and temporary folders.
- No private API keys or credentials are hardcoded in `src/` or `server.ts`.
- Run `npm run lint && npm run build` and `for f in tests/*.test.ts; do npx tsx "$f"; done` before pushing.

## 6. Database Migration (Optional Supabase Persistence)

Run migrations in `supabase/migrations/` in numeric order ending with `0004_anatomy_and_pharmacy_full.sql`, then wire `/api/pharmacy/saved` and `/api/pharmacy/cart` to authenticated Supabase queries with RLS enabled.
