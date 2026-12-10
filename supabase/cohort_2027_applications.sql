-- Cohort 2027 applications. Written only by /api/apply with the secret key.
-- RLS is on with no policies, so the public (anon/publishable) key can neither read nor write.
create table if not exists public.cohort_2027_applications (
  id            bigint generated always as identity primary key,
  reference     text not null unique,
  created_at    timestamptz not null default now(),
  full_name     text not null check (char_length(full_name) between 2 and 120),
  email         text not null check (char_length(email) between 5 and 200),
  phone         text not null check (char_length(phone) between 7 and 30),
  gender        text check (gender in ('Woman','Man','Non-binary','self-described')),
  institution   text not null check (char_length(institution) between 2 and 160),
  programme     text not null check (char_length(programme) between 2 and 160),
  year_of_study text not null,
  skills        text[] not null default '{}',
  motivation    text not null check (char_length(motivation) between 40 and 1500),
  experience    text check (char_length(experience) <= 1000),
  availability  text not null check (availability in ('yes','partly','no')),
  access_needs  text check (char_length(access_needs) <= 1000),
  heard_from    text check (char_length(heard_from) <= 160),
  consent_at    timestamptz not null,
  user_agent    text,
  status        text not null default 'new' check (status in ('new','shortlisted','offered','declined','withdrawn'))
);
create unique index if not exists cohort_2027_applications_email_key on public.cohort_2027_applications (lower(email));
alter table public.cohort_2027_applications enable row level security;
revoke all on public.cohort_2027_applications from anon, authenticated;
