-- AnatoScan AI — Migration 0003: AnatoScan Smart Pharmacy
-- Prepared for Supabase Free (PostgreSQL) with strict Row Level Security (RLS).
-- Apply AFTER 0002_patient_journey.sql in the Supabase SQL Editor.
-- Public reference catalog tables allow authenticated read-only access and require
-- service-role/admin verification for writes; patient-scoped records isolate strictly
-- to auth.uid() = user_id. Never store raw prescription photo/PDF bytes in columns.

-- 1. Manufacturers
CREATE TABLE IF NOT EXISTS public.manufacturers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL DEFAULT 'India',
  license_number TEXT,
  official_website TEXT,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('unverified', 'verified_source', 'partner_confirmed')) DEFAULT 'unverified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Therapeutic Categories (12 body-system educational classifications)
CREATE TABLE IF NOT EXISTS public.therapeutic_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  body_region_ids TEXT[] NOT NULL DEFAULT '{}',
  educational_summary TEXT NOT NULL DEFAULT '',
  clinical_review_note TEXT NOT NULL DEFAULT 'Educational category only — not a medicine recommendation.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Formulations (17 standardized dosage/product categories)
CREATE TABLE IF NOT EXISTS public.formulations (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category_name TEXT NOT NULL,
  use_classification TEXT NOT NULL CHECK (use_classification IN ('patient_use', 'prescription_only', 'hospital_use')) DEFAULT 'prescription_only',
  checkout_allowed_without_rx BOOLEAN NOT NULL DEFAULT FALSE,
  self_administration_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Medicines (Exact brand or strictly generic reference — never fabricated)
CREATE TABLE IF NOT EXISTS public.medicines (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT NOT NULL UNIQUE,
  brand_name TEXT NOT NULL,
  generic_name TEXT NOT NULL,
  composition TEXT NOT NULL DEFAULT '',
  product_strength TEXT NOT NULL DEFAULT '',
  dosage_form TEXT NOT NULL,
  pack_quantity TEXT NOT NULL DEFAULT '',
  barcode_gtin TEXT,
  manufacturer_id TEXT REFERENCES public.manufacturers(id) ON DELETE SET NULL,
  formulation_id TEXT REFERENCES public.formulations(id) ON DELETE SET NULL,
  therapeutic_category_id TEXT REFERENCES public.therapeutic_categories(id) ON DELETE SET NULL,
  use_classification TEXT NOT NULL CHECK (use_classification IN ('patient_use', 'prescription_only', 'hospital_use')) DEFAULT 'prescription_only',
  prescription_required BOOLEAN NOT NULL DEFAULT TRUE,
  is_controlled_drug BOOLEAN NOT NULL DEFAULT FALSE,
  approved_indication_summary TEXT NOT NULL DEFAULT '',
  safety_information TEXT NOT NULL DEFAULT '',
  record_origin TEXT NOT NULL CHECK (record_origin IN ('educational_reference', 'imported_dataset', 'licensed_partner_feed')) DEFAULT 'imported_dataset',
  source_name TEXT NOT NULL,
  source_url TEXT,
  approval_status TEXT NOT NULL CHECK (approval_status IN ('unverified', 'cdsco_referenced', 'partner_verified')) DEFAULT 'unverified',
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Product Images (Verified real-world product photographs ONLY — never AI packaging)
CREATE TABLE IF NOT EXISTS public.product_images (
  id TEXT PRIMARY KEY,
  medicine_id TEXT NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  match_level TEXT NOT NULL CHECK (match_level IN ('exact_brand', 'verified_generic_reference', 'unavailable')) DEFAULT 'unavailable',
  source_name TEXT NOT NULL,
  source_url TEXT,
  license_note TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Medicine Price References (Official NPPA ceiling / MRP / Jan Aushadhi — minor units INR paise)
CREATE TABLE IF NOT EXISTS public.medicine_price_references (
  id TEXT PRIMARY KEY,
  medicine_id TEXT NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  reference_type TEXT NOT NULL CHECK (reference_type IN ('nppa_ceiling_mrp', 'jan_aushadhi_mrp', 'manufacturer_mrp', 'partner_mrp')),
  mrp_minor BIGINT NOT NULL CHECK (mrp_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  pack_quantity TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT,
  effective_date DATE,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Pharmacy Partners (Licensed retail/hospital/Jan Aushadhi partners — never invented)
CREATE TABLE IF NOT EXISTS public.pharmacy_partners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  partner_type TEXT NOT NULL CHECK (partner_type IN ('retail', 'hospital', 'jan_aushadhi', 'verified_24h')),
  drug_license_number TEXT,
  address TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  pincode TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  google_place_id TEXT,
  opening_hours_text JSONB NOT NULL DEFAULT '[]'::jsonb,
  partnership_status TEXT NOT NULL CHECK (partnership_status IN ('directory_only', 'onboarding_pending', 'active_licensed_partner')) DEFAULT 'directory_only',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Inventory Quotations (Verified live seller quotes — never fabricated)
CREATE TABLE IF NOT EXISTS public.inventory_quotations (
  id TEXT PRIMARY KEY,
  medicine_id TEXT NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES public.pharmacy_partners(id) ON DELETE CASCADE,
  pack_quantity TEXT NOT NULL,
  selling_price_minor BIGINT NOT NULL CHECK (selling_price_minor >= 0),
  delivery_charge_minor BIGINT NOT NULL DEFAULT 0 CHECK (delivery_charge_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  stock_status TEXT NOT NULL CHECK (stock_status IN ('in_stock', 'low_stock', 'out_of_stock', 'unverified')) DEFAULT 'unverified',
  source_name TEXT NOT NULL,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- 9. Prescription Verifications (Patient-owned metadata only, zero raw images)
CREATE TABLE IF NOT EXISTS public.prescription_verifications (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT,
  source_scan_ref TEXT NOT NULL,
  extracted_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  matched_medicine_ids TEXT[] NOT NULL DEFAULT '{}',
  verification_status TEXT NOT NULL CHECK (verification_status IN ('extracted_pending_review', 'pharmacist_review_requested', 'pharmacist_verified', 'rejected')) DEFAULT 'extracted_pending_review',
  substitution_permitted BOOLEAN NOT NULL DEFAULT FALSE,
  consent_granted BOOLEAN NOT NULL DEFAULT FALSE CHECK (consent_granted = TRUE),
  pharmacist_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Pharmacy Orders (Honest inquiry/draft states; never fake confirmed orders or payments)
CREATE TABLE IF NOT EXISTS public.pharmacy_orders (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  partner_id TEXT REFERENCES public.pharmacy_partners(id) ON DELETE SET NULL,
  partner_name TEXT NOT NULL DEFAULT 'Unassigned — awaiting licensed partner confirmation',
  prescription_verification_id TEXT REFERENCES public.prescription_verifications(id) ON DELETE SET NULL,
  fulfillment_mode TEXT NOT NULL CHECK (fulfillment_mode IN ('pickup', 'delivery', 'hospital_inquiry')) DEFAULT 'pickup',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  quoted_total_minor BIGINT,
  currency TEXT NOT NULL DEFAULT 'INR',
  order_status TEXT NOT NULL CHECK (order_status IN ('inquiry_draft', 'awaiting_pharmacy_confirmation', 'pharmacist_review_required', 'cancelled')) DEFAULT 'inquiry_draft',
  payment_status TEXT NOT NULL CHECK (payment_status IN ('not_applicable_inquiry', 'unconnected_gateway')) DEFAULT 'not_applicable_inquiry',
  consent_granted BOOLEAN NOT NULL DEFAULT FALSE CHECK (consent_granted = TRUE),
  patient_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Source Verifications (Audit log of official dataset/API provenance)
CREATE TABLE IF NOT EXISTS public.source_verifications (
  id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  license_note TEXT,
  integration_status TEXT NOT NULL CHECK (integration_status IN ('reference_link_only', 'dataset_imported', 'api_unavailable', 'partner_live')) DEFAULT 'reference_link_only',
  record_count INTEGER NOT NULL DEFAULT 0,
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Data Import Logs (Tracks CSV/TSV/JSON imports, dedupe counts, validation errors)
CREATE TABLE IF NOT EXISTS public.data_import_logs (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_format TEXT NOT NULL CHECK (file_format IN ('csv', 'tsv', 'json')),
  source_name TEXT NOT NULL,
  source_url TEXT,
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_count INTEGER NOT NULL DEFAULT 0,
  deduped_count INTEGER NOT NULL DEFAULT 0,
  rejected_count INTEGER NOT NULL DEFAULT 0,
  error_summary JSONB NOT NULL DEFAULT '[]'::jsonb,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_medicines_generic ON public.medicines (LOWER(generic_name));
CREATE INDEX IF NOT EXISTS idx_medicines_brand ON public.medicines (LOWER(brand_name));
CREATE INDEX IF NOT EXISTS idx_medicines_barcode ON public.medicines (barcode_gtin) WHERE barcode_gtin IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_price_refs_medicine ON public.medicine_price_references (medicine_id);
CREATE INDEX IF NOT EXISTS idx_inv_quotes_medicine ON public.inventory_quotations (medicine_id);
CREATE INDEX IF NOT EXISTS idx_rx_verify_user ON public.prescription_verifications (user_id);
CREATE INDEX IF NOT EXISTS idx_pharmacy_orders_user ON public.pharmacy_orders (user_id);

-- Updated_at triggers
DROP TRIGGER IF EXISTS trg_manufacturers_updated ON public.manufacturers;
CREATE TRIGGER trg_manufacturers_updated BEFORE UPDATE ON public.manufacturers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_medicines_updated ON public.medicines;
CREATE TRIGGER trg_medicines_updated BEFORE UPDATE ON public.medicines FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_partners_updated ON public.pharmacy_partners;
CREATE TRIGGER trg_partners_updated BEFORE UPDATE ON public.pharmacy_partners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rx_verify_updated ON public.prescription_verifications;
CREATE TRIGGER trg_rx_verify_updated BEFORE UPDATE ON public.prescription_verifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pharmacy_orders_updated ON public.pharmacy_orders;
CREATE TRIGGER trg_pharmacy_orders_updated BEFORE UPDATE ON public.pharmacy_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security (RLS) on ALL 12 tables
ALTER TABLE public.manufacturers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.therapeutic_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.formulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_price_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_import_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only policies for reference catalog tables (writes restricted to service_role)
CREATE POLICY "read_manufacturers" ON public.manufacturers FOR SELECT USING (TRUE);
CREATE POLICY "read_therapeutic_categories" ON public.therapeutic_categories FOR SELECT USING (TRUE);
CREATE POLICY "read_formulations" ON public.formulations FOR SELECT USING (TRUE);
CREATE POLICY "read_medicines" ON public.medicines FOR SELECT USING (TRUE);
CREATE POLICY "read_product_images" ON public.product_images FOR SELECT USING (TRUE);
CREATE POLICY "read_price_references" ON public.medicine_price_references FOR SELECT USING (TRUE);
CREATE POLICY "read_pharmacy_partners" ON public.pharmacy_partners FOR SELECT USING (TRUE);
CREATE POLICY "read_inventory_quotations" ON public.inventory_quotations FOR SELECT USING (TRUE);
CREATE POLICY "read_source_verifications" ON public.source_verifications FOR SELECT USING (TRUE);

-- Strict user isolation policies for patient-owned records
CREATE POLICY "rx_verify_own_all" ON public.prescription_verifications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "pharmacy_orders_own_all" ON public.pharmacy_orders
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "import_logs_own_select" ON public.data_import_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "import_logs_own_insert" ON public.data_import_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
