-- 0008: extra details used by the Our Work, News and Stories pages. Safe to run more than once.
alter table public.works   add column if not exists location   jsonb;
alter table public.works   add column if not exists detail     jsonb;
alter table public.works   add column if not exists youtube_id text;
alter table public.news    add column if not exists tag        jsonb;
alter table public.stories add column if not exists category   jsonb;
alter table public.stories add column if not exists location   jsonb;
