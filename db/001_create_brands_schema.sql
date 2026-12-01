-- Migration: Create public.brands schema with guest read-only RLS
-- Run this FIRST in Supabase SQL Editor or via Supabase CLI migrations

begin;

-- 1. Enable pgcrypto extension for gen_random_uuid()
create extension if not exists "pgcrypto";

-- 2. Trigger function to keep updated_at in sync
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

-- 3. Main brands table
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  brand_id text not null unique check (brand_id ~ '^[a-z0-9-]+$'),
  brand_name text not null,
  contract_title text not null,
  tagline text not null,

  -- Suggested starter prompts
  icebreakers text[] not null default '{}'::text[],

  -- Structured JSONB payloads with key validation
  mascot_identity jsonb not null check (
    mascot_identity ?& array['mascot_name', 'role', 'traits', 'catchphrase', 'forbidden_styles']
  ),
  theme_config jsonb not null check (
    theme_config ?& array[
      'bg_app', 'bg_surface', 'text_primary', 'text_muted',
      'accent_primary', 'camellia_flower', 'border_subtle', 'fonts'
    ]
  ),
  avatar_config jsonb not null check (
    avatar_config ?& array['face_ascii', 'mini_by_mood']
  ),
  company_lore jsonb not null check (
    company_lore ?& array[
      'origin_story', 'what_we_do', 'values',
      'vision', 'lifestyle_and_culture', 'promo_headline'
    ]
  ),

  -- Status & timestamps
  is_active boolean not null default true,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

-- 4. Indexes
create index if not exists idx_brands_brand_id on public.brands (brand_id);
create index if not exists idx_brands_is_active on public.brands (is_active) where is_active = true;
create index if not exists idx_brands_mascot_gin on public.brands using gin (mascot_identity);
create index if not exists idx_brands_lore_gin on public.brands using gin (company_lore);

-- 5. Updated_at trigger
drop trigger if exists on_brands_updated on public.brands;
create trigger on_brands_updated
  before update on public.brands
  for each row
  execute function public.handle_updated_at();

-- 6. Row Level Security (RLS): public read-only for active brands, no client writes
alter table public.brands enable row level security;

drop policy if exists "Authenticated users can manage brands" on public.brands;
drop policy if exists "Public read access for active brands" on public.brands;

create policy "Public read access for active brands"
  on public.brands
  for select
  to anon, authenticated
  using (is_active = true);

-- 7. View returning the exact original JSON payload structure
create or replace view public.brands_json_view
with (security_invoker = false) as
select
  brand_id,
  jsonb_build_object(
    'brand_id', brand_id,
    'brand_name', brand_name,
    'contract_title', contract_title,
    'tagline', tagline,
    'icebreakers', to_jsonb(icebreakers),
    'mascot_identity', mascot_identity,
    'theme_config', theme_config,
    'avatar_config', avatar_config,
    'company_lore', company_lore
  ) as payload
from public.brands
where is_active = true;

-- Grant read access on the view to anon and authenticated roles
grant select on public.brands_json_view to anon, authenticated;

commit;