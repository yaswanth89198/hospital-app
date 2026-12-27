-- AnatoScan AI — Migration 0002: Complete Patient Journey Assistant
-- Prepared for Supabase Free (PostgreSQL) with strict Row Level Security (RLS).
-- Apply AFTER 0001_init_anatoscan.sql in the Supabase SQL Editor.
-- Every table isolates data strictly to auth.uid() = user_id.

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Patient Profiles (supports family member separation)
CREATE TABLE IF NOT EXISTS public.patient_profiles (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  relation_label TEXT NOT NULL DEFAULT 'Self',
  preferred_language TEXT NOT NULL DEFAULT 'en',
  mobility_notes TEXT,
  allergies_note TEXT,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'user_confirmed',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Smart OP Queue Tracker
CREATE TABLE IF NOT EXISTS public.op_queue_records (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  linked_op_id TEXT,
  hospital_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  doctor_name TEXT NOT NULL DEFAULT '',
  token_number TEXT NOT NULL DEFAULT '',
  visit_date DATE NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('manual', 'integration_unavailable')) DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'scheduled',
  currently_serving_token TEXT NOT NULL DEFAULT '',
  estimated_wait_note TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Hospital Journey Tracker (12 customizable stages stored as JSONB)
CREATE TABLE IF NOT EXISTS public.hospital_journeys (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  linked_op_id TEXT,
  title TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  visit_date DATE NOT NULL,
  compass_mode TEXT NOT NULL CHECK (compass_mode IN ('manual', 'live_unavailable')) DEFAULT 'manual',
  current_stage_id TEXT NOT NULL,
  stages JSONB NOT NULL DEFAULT '[]'::jsonb,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'user_confirmed',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Discharge Companion
CREATE TABLE IF NOT EXISTS public.discharge_records (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  hospital_name TEXT NOT NULL,
  discharge_date DATE NOT NULL,
  doctor_name TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  raw_summary_text TEXT NOT NULL DEFAULT '',
  red_flags_documented TEXT NOT NULL DEFAULT '',
  follow_up_date DATE,
  follow_up_notes TEXT NOT NULL DEFAULT '',
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  storage_path TEXT,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Hospital Bill Decoder (integer minor units)
CREATE TABLE IF NOT EXISTS public.hospital_bills (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  hospital_name TEXT NOT NULL,
  bill_number TEXT NOT NULL DEFAULT '',
  bill_date DATE NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  stated_total_minor BIGINT,
  paid_minor BIGINT NOT NULL DEFAULT 0,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  storage_path TEXT,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Insurance Claim Tracker (masked identifiers only)
CREATE TABLE IF NOT EXISTS public.insurance_claims (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  scheme_or_insurer TEXT NOT NULL,
  is_govt_scheme BOOLEAN NOT NULL DEFAULT FALSE,
  policy_number_masked TEXT NOT NULL DEFAULT '',
  claim_ref TEXT NOT NULL DEFAULT '',
  hospital_name TEXT NOT NULL DEFAULT '',
  admission_date DATE,
  discharge_date DATE,
  claimed_amount_minor BIGINT NOT NULL DEFAULT 0,
  approved_amount_minor BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'preparing',
  checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  query_notes TEXT NOT NULL DEFAULT '',
  next_action_date DATE,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Doctor Referral Tracker
CREATE TABLE IF NOT EXISTS public.doctor_referrals (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  referring_doctor TEXT NOT NULL DEFAULT '',
  referring_hospital TEXT NOT NULL DEFAULT '',
  referred_to_doctor TEXT NOT NULL DEFAULT '',
  referred_to_specialty TEXT NOT NULL DEFAULT '',
  referred_to_hospital TEXT NOT NULL DEFAULT '',
  referral_date DATE NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  urgency_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_appointment',
  follow_up_date DATE,
  storage_path TEXT,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Medical Certificate Organizer
CREATE TABLE IF NOT EXISTS public.medical_certificates (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  issuer_or_recipient TEXT NOT NULL DEFAULT '',
  issue_date DATE NOT NULL,
  valid_from DATE,
  valid_to DATE,
  reference_number TEXT,
  body_text TEXT NOT NULL DEFAULT '',
  is_official_signed_document BOOLEAN NOT NULL DEFAULT FALSE,
  storage_path TEXT,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Pending Medical Report Tracker
CREATE TABLE IF NOT EXISTS public.pending_reports (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  lab_or_hospital_name TEXT NOT NULL DEFAULT '',
  ordered_by_doctor TEXT,
  sample_given_date DATE NOT NULL,
  expected_date DATE,
  receipt_number TEXT,
  status TEXT NOT NULL DEFAULT 'sample_given',
  notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Test Preparation Assistant (verbatim clinician instructions only)
CREATE TABLE IF NOT EXISTS public.test_prep_records (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  scheduled_date DATE,
  scheduled_time TEXT,
  lab_or_hospital_name TEXT NOT NULL DEFAULT '',
  clinician_instructions_verbatim TEXT NOT NULL DEFAULT '',
  instruction_confirmed_by_user BOOLEAN NOT NULL DEFAULT FALSE,
  bring_documents_note TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Medical Report Timeline / Comparison
CREATE TABLE IF NOT EXISTS public.report_timeline_entries (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  value_numeric DOUBLE PRECISION NOT NULL,
  value_text TEXT NOT NULL,
  unit TEXT NOT NULL,
  method_or_sample TEXT NOT NULL DEFAULT '',
  lab_name TEXT NOT NULL DEFAULT '',
  report_date DATE NOT NULL,
  ref_range_low DOUBLE PRECISION,
  ref_range_high DOUBLE PRECISION,
  ref_range_text TEXT,
  source_file_name TEXT,
  notes TEXT,
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Doctor Visit Briefs
CREATE TABLE IF NOT EXISTS public.doctor_visit_briefs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  region_id TEXT NOT NULL,
  region_name TEXT NOT NULL,
  laterality TEXT NOT NULL DEFAULT 'unspecified',
  chief_concern TEXT NOT NULL DEFAULT '',
  symptoms TEXT NOT NULL DEFAULT '',
  onset_and_duration TEXT NOT NULL DEFAULT '',
  severity_note TEXT NOT NULL DEFAULT '',
  medical_history TEXT NOT NULL DEFAULT '',
  allergies TEXT NOT NULL DEFAULT '',
  current_medicines TEXT NOT NULL DEFAULT '',
  attached_report_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  attached_prescription_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  questions_for_doctor JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'user_confirmed',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Patient Voice Bridge History
CREATE TABLE IF NOT EXISTS public.voice_bridge_history (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_profile_id TEXT NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  source_lang TEXT NOT NULL,
  target_lang TEXT NOT NULL,
  original_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  translation_provider TEXT NOT NULL DEFAULT 'manual_fallback',
  user_corrected BOOLEAN NOT NULL DEFAULT FALSE,
  confirmed_by_patient BOOLEAN NOT NULL DEFAULT FALSE,
  selected_region_id TEXT,
  direction TEXT NOT NULL DEFAULT 'patient_to_doctor',
  source TEXT NOT NULL DEFAULT 'user_manual',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  consent_status TEXT NOT NULL DEFAULT 'granted',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Strict Row Level Security & updated_at Triggers on all 13 tables
DO $$
DECLARE
  t TEXT;
  tbls TEXT[] := ARRAY[
    'patient_profiles',
    'op_queue_records',
    'hospital_journeys',
    'discharge_records',
    'hospital_bills',
    'insurance_claims',
    'doctor_referrals',
    'medical_certificates',
    'pending_reports',
    'test_prep_records',
    'report_timeline_entries',
    'doctor_visit_briefs',
    'voice_bridge_history'
  ];
BEGIN
  FOREACH t IN ARRAY tbls LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_owner_all', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      t || '_owner_all',
      t
    );
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I;', t || '_set_updated_at', t);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      t || '_set_updated_at',
      t
    );
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (user_id, updated_at DESC);', 'idx_' || t || '_user_updated', t);
  END LOOP;
END $$;
