-- AnatoScan AI — Supabase Free Tier Initial Schema & Row Level Security (RLS)
-- Apply this migration in the Supabase SQL Editor for a free project (no paid add-ons required).
-- Every user-owned table enforces strict RLS so authenticated users access ONLY their own rows.

create extension if not exists pgcrypto;

-- Helper trigger for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. User Profiles
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  age text,
  blood_group text,
  phone text,
  preferred_language text not null default 'en',
  distance_unit text not null default 'km',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_profiles enable row level security;
drop policy if exists "user_profiles_select_own" on public.user_profiles;
drop policy if exists "user_profiles_insert_own" on public.user_profiles;
drop policy if exists "user_profiles_update_own" on public.user_profiles;
create policy "user_profiles_select_own" on public.user_profiles for select using (auth.uid() = id);
create policy "user_profiles_insert_own" on public.user_profiles for insert with check (auth.uid() = id);
create policy "user_profiles_update_own" on public.user_profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at before update on public.user_profiles for each row execute function public.set_updated_at();

-- 2. Consent Records (explicitly separates document_processing from cloud_storage)
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (consent_type in ('document_processing', 'cloud_storage', 'calendar_reminders')),
  granted boolean not null,
  policy_version text not null default '1.0',
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists idx_consent_records_user on public.consent_records(user_id, consent_type);
alter table public.consent_records enable row level security;
drop policy if exists "consent_records_all_own" on public.consent_records;
create policy "consent_records_all_own" on public.consent_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. Health Calendar Events
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_date date not null,
  event_time text,
  title text not null,
  category text not null check (category in ('appointment', 'followup', 'prescription_reminder', 'report_date')),
  notes text,
  user_verified_prescription boolean not null default false,
  linked_op_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rx_reminder_requires_verification check (
    category <> 'prescription_reminder' or user_verified_prescription = true
  )
);
create index if not exists idx_calendar_events_user_date on public.calendar_events(user_id, event_date);
alter table public.calendar_events enable row level security;
drop policy if exists "calendar_events_all_own" on public.calendar_events;
create policy "calendar_events_all_own" on public.calendar_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_calendar_events_updated_at on public.calendar_events;
create trigger trg_calendar_events_updated_at before update on public.calendar_events for each row execute function public.set_updated_at();

-- 4. Prescription Records (only saved with explicit cloud_storage consent)
create table if not exists public.prescription_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text, -- path inside private patient-documents bucket: <uid>/<filename>
  raw_text text,
  document_type text check (document_type in ('printed', 'handwritten', 'mixed', 'unclear')),
  image_quality text check (image_quality in ('good', 'fair', 'poor')),
  items_json jsonb not null default '[]'::jsonb,
  has_partial_results boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_prescription_records_user on public.prescription_records(user_id, created_at desc);
alter table public.prescription_records enable row level security;
drop policy if exists "prescription_records_all_own" on public.prescription_records;
create policy "prescription_records_all_own" on public.prescription_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_prescription_records_updated_at on public.prescription_records;
create trigger trg_prescription_records_updated_at before update on public.prescription_records for each row execute function public.set_updated_at();

-- 5. Medical Report Records (only saved with explicit cloud_storage consent)
create table if not exists public.medical_report_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text,
  category text,
  report_title text,
  report_date text,
  parameters_json jsonb not null default '[]'::jsonb,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_medical_report_records_user on public.medical_report_records(user_id, created_at desc);
alter table public.medical_report_records enable row level security;
drop policy if exists "medical_report_records_all_own" on public.medical_report_records;
create policy "medical_report_records_all_own" on public.medical_report_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_medical_report_records_updated_at on public.medical_report_records;
create trigger trg_medical_report_records_updated_at before update on public.medical_report_records for each row execute function public.set_updated_at();

-- 6. OP Appointments
create table if not exists public.appointments_op (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference_number text not null,
  hospital_id text,
  hospital_name text not null,
  hospital_address text,
  hospital_phone text,
  portal_url text,
  department text,
  doctor_name text,
  patient_name text not null,
  patient_age text,
  patient_phone text,
  blood_group text,
  concern text,
  visit_date text,
  slot text,
  notes text,
  status text not null default 'draft',
  confirmation_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_appointments_op_user on public.appointments_op(user_id, created_at desc);
alter table public.appointments_op enable row level security;
drop policy if exists "appointments_op_all_own" on public.appointments_op;
create policy "appointments_op_all_own" on public.appointments_op for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_appointments_op_updated_at on public.appointments_op;
create trigger trg_appointments_op_updated_at before update on public.appointments_op for each row execute function public.set_updated_at();

-- 7. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'update',
  severity text not null default 'info',
  read boolean not null default false,
  dismissed boolean not null default false,
  action_type text,
  action_payload text,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "notifications_all_own" on public.notifications;
create policy "notifications_all_own" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. Private Storage Bucket for Patient Documents (public = false)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'patient-documents',
  'patient-documents',
  false,
  15728640, -- 15 MB per file
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = 15728640,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Storage RLS: users may only access files under their own <auth.uid()>/ folder
drop policy if exists "patient_docs_select_own" on storage.objects;
drop policy if exists "patient_docs_insert_own" on storage.objects;
drop policy if exists "patient_docs_update_own" on storage.objects;
drop policy if exists "patient_docs_delete_own" on storage.objects;

create policy "patient_docs_select_own" on storage.objects
  for select using (
    bucket_id = 'patient-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "patient_docs_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'patient-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "patient_docs_update_own" on storage.objects
  for update using (
    bucket_id = 'patient-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "patient_docs_delete_own" on storage.objects
  for delete using (
    bucket_id = 'patient-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
