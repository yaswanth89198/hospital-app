-- AnatoScan AI Migration 0004: Structured Anatomy Dataset, 196-Slot Manifest,
-- Age/Sex References, Saved Pharmacy Products, Availability Inquiry Cart & Preferences.
-- All user-owned tables enforce strict Row-Level Security (RLS).

create table if not exists public.anatomy_structures (
  structure_id text primary key,
  english_name text not null,
  telugu_name text not null,
  scientific_name text not null,
  region_id text not null,
  also_in_regions text[] not null default '{}',
  system text not null check (system in ('bones','muscles','nerves','skin','organs','vessels')),
  paired text check (paired in ('paired','unpaired','group')),
  description text not null,
  location text not null,
  function_text text not null,
  verified_count text,
  related_structures text[] not null default '{}',
  age_related_changes text not null,
  sex_differences text not null,
  reference_image_path text,
  reference_image_note text,
  source_name text not null,
  source_url text,
  review_status text not null default 'educational_reference_pending_clinical_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_anatomy_structures_region on public.anatomy_structures (region_id);
create index if not exists idx_anatomy_structures_system on public.anatomy_structures (system);

create table if not exists public.anatomy_assets (
  asset_id text primary key,
  manifest_key text not null unique,
  structure_id text references public.anatomy_structures(structure_id) on delete set null,
  age_group text not null,
  sex text not null check (sex in ('male','female')),
  region text not null default 'full_body',
  layer text not null check (layer in ('overview','bones','muscles','nerves','skin','organs','vessels')),
  view_side text not null check (view_side in ('front','back')),
  image_path text,
  intrinsic_width integer,
  intrinsic_height integer,
  sha256_prefix text,
  source_name text not null,
  license text not null,
  review_status text not null default 'pending_curation',
  clinically_approved boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_anatomy_assets_profile on public.anatomy_assets (age_group, sex, view_side, layer);

create table if not exists public.anatomy_age_sex_references (
  id text primary key,
  age_group text not null,
  sex text not null check (sex in ('male','female')),
  skeleton_note text not null,
  muscles_note text not null,
  nerves_organs_note text not null,
  sex_specific_note text not null,
  pediatric_fusion_warning text,
  updated_at timestamptz not null default now(),
  unique (age_group, sex)
);

create table if not exists public.pharmacy_saved_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  brand_name text not null default '',
  generic_name text not null,
  product_strength text not null,
  dosage_form text not null,
  pack_quantity text not null default '',
  saved_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.pharmacy_inquiry_carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  medicine_name text not null,
  generic_name text not null default '',
  product_strength text not null,
  dosage_form text not null,
  pack_quantity text not null default 'Reference pack',
  quantity integer not null default 1 check (quantity > 0 and quantity <= 20),
  use_class text not null check (use_class in ('patient_use','prescription_only','hospital_use')),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language_code text not null default 'en',
  distance_unit text not null default 'km' check (distance_unit in ('km','mi')),
  consent_saved_metadata boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Enable RLS
alter table public.anatomy_structures enable row level security;
alter table public.anatomy_assets enable row level security;
alter table public.anatomy_age_sex_references enable row level security;
alter table public.pharmacy_saved_products enable row level security;
alter table public.pharmacy_inquiry_carts enable row level security;
alter table public.user_preferences enable row level security;

-- Public read-only access for non-personal educational anatomy reference tables
drop policy if exists "anatomy_structures_read" on public.anatomy_structures;
create policy "anatomy_structures_read" on public.anatomy_structures for select using (true);

drop policy if exists "anatomy_assets_read" on public.anatomy_assets;
create policy "anatomy_assets_read" on public.anatomy_assets for select using (true);

drop policy if exists "anatomy_age_sex_read" on public.anatomy_age_sex_references;
create policy "anatomy_age_sex_read" on public.anatomy_age_sex_references for select using (true);

-- Strict owner-only policies for user-saved products, carts, and preferences
drop policy if exists "saved_products_owner" on public.pharmacy_saved_products;
create policy "saved_products_owner" on public.pharmacy_saved_products
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "inquiry_cart_owner" on public.pharmacy_inquiry_carts;
create policy "inquiry_cart_owner" on public.pharmacy_inquiry_carts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user_preferences_owner" on public.user_preferences;
create policy "user_preferences_owner" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
