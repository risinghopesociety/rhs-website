-- Our Team: contact buttons and a few extra details shown with each member's photo.
alter table public.team_members
  add column if not exists phone          text,
  add column if not exists whatsapp       text,
  add column if not exists email          text,
  add column if not exists facebook       text,
  add column if not exists instagram      text,
  add column if not exists youtube        text,
  add column if not exists since_year     text,
  add column if not exists city           jsonb,
  add column if not exists qualification  jsonb,
  add column if not exists looks_after    jsonb;
